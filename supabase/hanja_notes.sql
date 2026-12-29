-- GeulSpace 0.6.1: Общий серверный кэш ИИ-разборов 한자 (0 токенов на повтор для всех!)
-- Выполните один раз в Supabase → SQL Editor → Run

create table if not exists public.hanja_notes (
  hanja text primary key,
  hangul text,
  meaning text,
  ai_md text not null,
  updated_at timestamptz not null default now()
);

alter table public.hanja_notes enable row level security;
grant select, insert, update on public.hanja_notes to authenticated;

drop policy if exists "hanja_notes_select_wl" on public.hanja_notes;
create policy "hanja_notes_select_wl" on public.hanja_notes
  for select to authenticated
  using (public.is_whitelisted());

drop policy if exists "hanja_notes_insert_wl" on public.hanja_notes;
create policy "hanja_notes_insert_wl" on public.hanja_notes
  for insert to authenticated
  with check (public.is_whitelisted());

drop policy if exists "hanja_notes_update_wl" on public.hanja_notes;
create policy "hanja_notes_update_wl" on public.hanja_notes
  for update to authenticated
  using (public.is_whitelisted())
  with check (public.is_whitelisted());
