-- GeulSpace: управляемая ссылка-приглашение (открыть / закрыть / обновить адрес)
-- Хранит ровно 1 строку (< 100 байт в базе навсегда).
-- Выполните целиком в Supabase → SQL Editor → Run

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

-- Активация входа по открытой ссылке: добавляет Google email во whitelist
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

  -- Если аккаунт уже в whitelist, просто пропускаем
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
