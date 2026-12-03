-- Sanjeevi database schema
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run

create extension if not exists "pgcrypto";

-- Each person who completes the onboarding (name, age, health issues)
create table if not exists public.profiles (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 40),
  age          int  not null check (age between 3 and 120),
  health_notes text check (char_length(health_notes) <= 300),
  created_at   timestamptz not null default now()
);

-- Every question and answer
create table if not exists public.messages (
  id           bigint generated always as identity primary key,
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  role         text not null check (role in ('user', 'bot')),
  content      text not null,
  out_of_scope boolean not null default false,
  created_at   timestamptz not null default now()
);

create index if not exists messages_profile_id_idx on public.messages (profile_id, created_at);

-- Lock the tables: the app only talks to Supabase from the server using the
-- service role key, so the public (anon) key gets NO access at all.
alter table public.profiles enable row level security;
alter table public.messages enable row level security;

-- Handy view for you: how many questions were asked and how many were off-topic
create or replace view public.usage_summary
with (security_invoker = true) as
select
  date_trunc('day', m.created_at)::date             as day,
  count(*) filter (where m.role = 'user')           as questions,
  count(*) filter (where m.out_of_scope)            as off_topic_blocked,
  count(distinct m.profile_id)                      as users
from public.messages m
group by 1
order by 1 desc;
