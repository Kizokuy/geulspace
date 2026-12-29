-- GeulSpace: закрытый контур (Google Auth + Whitelist + синхронизация прогресса)
-- Вставьте этот скрипт целиком в Supabase → SQL Editor → Run

-- 1. Белый список приглашённых email (только для администратора)
create table if not exists public.whitelist (
  email text primary key,
  note text,
  added_at timestamptz not null default now()
);

alter table public.whitelist enable row level security;
-- Никто из клиентов не может читать весь список друзей (защита приватности)

-- 2. Безопасная проверка, есть ли текущий пользователь в whitelist
create or replace function public.is_whitelisted()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.whitelist w
    where lower(w.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_whitelisted() to authenticated;

-- 3. Таблица синхронизации данных пользователя
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  drafts jsonb not null default '{}'::jsonb,
  history jsonb not null default '{}'::jsonb,
  custom_tasks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

-- Жёсткие RLS-политики: доступ только к СВОИМ данным И только если email в whitelist
drop policy if exists "user_state_select_own" on public.user_state;
create policy "user_state_select_own" on public.user_state
  for select to authenticated
  using (auth.uid() = user_id and public.is_whitelisted());

drop policy if exists "user_state_insert_own" on public.user_state;
create policy "user_state_insert_own" on public.user_state
  for insert to authenticated
  with check (auth.uid() = user_id and public.is_whitelisted());

drop policy if exists "user_state_update_own" on public.user_state;
create policy "user_state_update_own" on public.user_state
  for update to authenticated
  using (auth.uid() = user_id and public.is_whitelisted())
  with check (auth.uid() = user_id and public.is_whitelisted());

drop policy if exists "user_state_delete_own" on public.user_state;
create policy "user_state_delete_own" on public.user_state
  for delete to authenticated
  using (auth.uid() = user_id and public.is_whitelisted());

-- 4. Добавьте свой email и email друзей (раскомментируйте и замените):
-- insert into public.whitelist (email, note) values
--   ('your-email@gmail.com', 'Владелец'),
--   ('friend@gmail.com', 'Друг');
