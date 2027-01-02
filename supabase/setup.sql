-- GeulSpace: закрытый контур + панель владельца (приглашение друзей)
-- Вставьте этот скрипт целиком в Supabase → SQL Editor → Run

-- 1. Белый список приглашённых email (ультралёгкий: только 2 доп. поля, ~9 байт/пользователь)
create table if not exists public.whitelist (
  email text primary key,
  note text,
  added_at timestamptz not null default now(),
  last_seen_at timestamptz,
  can_invite boolean not null default false
);

-- Для уже созданной таблицы (безопасно выполнять повторно):
alter table public.whitelist add column if not exists last_seen_at timestamptz;
alter table public.whitelist add column if not exists can_invite boolean not null default false;

alter table public.whitelist enable row level security;

-- 2. Таблица администраторов (владельцев)
create table if not exists public.admins (
  email text primary key,
  added_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- 3. Безопасные функции проверки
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

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.can_invite_users()
returns boolean
language sql
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1
    from public.whitelist w
    where lower(w.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and w.can_invite = true
  );
$$;

-- Сверхлёгкий пинг «онлайн» (только перезаписывает 1 timestamp в своей строке, 0 логов)
create or replace function public.ping_presence()
returns void
language sql
security definer
set search_path = public
as $$
  update public.whitelist
  set last_seen_at = now()
  where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

grant execute on function public.is_whitelisted() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_invite_users() to authenticated;
grant execute on function public.ping_presence() to authenticated;

-- 4. Права и RLS-политики для whitelist:
--    видеть/менять роли/удалять может ТОЛЬКО владелец; приглашать может владелец или пользователь с can_invite = true
grant select, insert, update, delete on public.whitelist to authenticated;

drop policy if exists "whitelist_admin_select" on public.whitelist;
create policy "whitelist_admin_select" on public.whitelist
  for select to authenticated
  using (public.is_admin());

drop policy if exists "whitelist_admin_insert" on public.whitelist;
create policy "whitelist_admin_insert" on public.whitelist
  for insert to authenticated
  with check (public.can_invite_users() and coalesce(can_invite, false) = false);

drop policy if exists "whitelist_admin_update" on public.whitelist;
create policy "whitelist_admin_update" on public.whitelist
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "whitelist_admin_delete" on public.whitelist;
create policy "whitelist_admin_delete" on public.whitelist
  for delete to authenticated
  using (public.is_admin());

-- 5. Таблица синхронизации данных пользователя
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  drafts jsonb not null default '{}'::jsonb,
  history jsonb not null default '{}'::jsonb,
  custom_tasks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;
grant select, insert, update, delete on public.user_state to authenticated;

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

-- 6. Назначьте себя администратором (выполните один раз со своим email):
-- insert into public.admins (email) values ('your-email@gmail.com') on conflict do nothing;
-- insert into public.whitelist (email, note) values ('your-email@gmail.com', 'Владелец') on conflict do nothing;

-- 7. Лёгкий индекс для масштабирования и мониторинга неактивных записей
create index if not exists idx_user_state_updated_at on public.user_state (updated_at desc);

-- 8. Управляемая ссылка-приглашение (ровно 1 строка: открыть / закрыть / сгенерировать новый адрес)
create table if not exists public.invite_link_state (
  id int primary key check (id = 1),
  token text not null,
  is_active boolean not null default false,
  uses_count int not null default 0,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.invite_link_state enable row level security;
grant select, insert, update on public.invite_link_state to authenticated;

drop policy if exists "invite_link_state_admin_select" on public.invite_link_state;
create policy "invite_link_state_admin_select" on public.invite_link_state
  for select to authenticated
  using (public.is_admin());

drop policy if exists "invite_link_state_admin_insert" on public.invite_link_state;
create policy "invite_link_state_admin_insert" on public.invite_link_state
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "invite_link_state_admin_update" on public.invite_link_state;
create policy "invite_link_state_admin_update" on public.invite_link_state
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.redeem_invite_token(p_token text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_row public.invite_link_state%rowtype;
begin
  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if v_email = '' or p_token is null or length(trim(p_token)) < 16 then
    return 'invalid';
  end if;

  if exists (select 1 from public.whitelist where lower(email) = v_email) then
    return 'already_whitelisted';
  end if;

  select * into v_row
  from public.invite_link_state
  where id = 1;

  if not found or v_row.is_active is not true then
    return 'closed';
  end if;

  if v_row.token <> trim(p_token) then
    return 'invalid';
  end if;

  insert into public.whitelist (email, note, can_invite)
  values (v_email, 'По ссылке', false)
  on conflict (email) do nothing;

  update public.invite_link_state
  set uses_count = uses_count + 1
  where id = 1;

  return 'ok';
end;
$$;

grant execute on function public.redeem_invite_token(text) to authenticated;

-- Полезный запрос проверки размера таблиц (опционально, запускать вручную):
-- select
--   relname as table_name,
--   pg_size_pretty(pg_total_relation_size(relid)) as total_size,
--   n_live_tup as approx_rows
-- from pg_stat_user_tables
-- where schemaname = 'public'
-- order by pg_total_relation_size(relid) desc;
