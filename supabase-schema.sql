-- Выполните этот SQL в Supabase -> SQL Editor при подключении облачной БД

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

alter table public.user_state enable row level security;

create policy "Users manage own state"
on public.user_state
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
