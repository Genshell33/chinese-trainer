-- Выполните этот SQL один раз в Supabase -> SQL Editor -> New query -> Run

create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  progress jsonb not null default '{}'::jsonb,
  records jsonb not null default '{}'::jsonb,
  plan jsonb not null default 'null'::jsonb,
  custom_words jsonb not null default '[]'::jsonb,
  custom_exercises jsonb not null default '[]'::jsonb,
  custom_scenes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.user_state to authenticated;

alter table public.user_state enable row level security;

drop policy if exists "Users manage own state" on public.user_state;

create policy "Users manage own state"
on public.user_state
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
