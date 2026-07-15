create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  learning_started_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.task_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint task_progress_user_task_unique unique (user_id, task_id)
);

create table if not exists public.project_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null,
  status text not null default 'not_started',
  note text not null default '',
  updated_at timestamptz not null default now(),
  constraint project_progress_status_valid
    check (status in ('not_started', 'in_progress', 'completed')),
  constraint project_progress_user_project_unique unique (user_id, project_id)
);

create table if not exists public.weekly_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number integer not null,
  content text not null default '',
  updated_at timestamptz not null default now(),
  constraint weekly_notes_week_number_valid
    check (week_number between 1 and 12),
  constraint weekly_notes_user_week_unique unique (user_id, week_number)
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists task_progress_touch_updated_at on public.task_progress;
create trigger task_progress_touch_updated_at
before update on public.task_progress
for each row execute function public.touch_updated_at();

drop trigger if exists project_progress_touch_updated_at on public.project_progress;
create trigger project_progress_touch_updated_at
before update on public.project_progress
for each row execute function public.touch_updated_at();

drop trigger if exists weekly_notes_touch_updated_at on public.weekly_notes;
create trigger weekly_notes_touch_updated_at
before update on public.weekly_notes
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

drop trigger if exists auth_users_create_profile on auth.users;
create trigger auth_users_create_profile
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.task_progress enable row level security;
alter table public.project_progress enable row level security;
alter table public.weekly_notes enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles
for select
using ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles
for update
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists task_progress_all_own on public.task_progress;
create policy task_progress_all_own
on public.task_progress
for all
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists project_progress_all_own on public.project_progress;
create policy project_progress_all_own
on public.project_progress
for all
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists weekly_notes_all_own on public.weekly_notes;
create policy weekly_notes_all_own
on public.weekly_notes
for all
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
