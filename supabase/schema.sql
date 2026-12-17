-- IronLens — Supabase PostgreSQL Schema & Row Level Security
-- Run this script in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. User Profiles & Subscription State (IronLens Pro)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  is_pro boolean not null default false,
  pro_plan text check (pro_plan in ('monthly', 'yearly', 'lifetime')),
  scans_used_this_week integer not null default 0,
  scans_reset_at timestamptz not null default now(),
  glass_tint text not null default 'default' check (glass_tint in ('default', 'midnight', 'emerald', 'gold')),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage own profiles" on public.profiles;
create policy "Users can manage own profiles"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. User Preferences & Goals
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  daily_calorie_goal integer not null default 450,
  daily_workout_goal integer not null default 1,
  daily_minutes_goal integer not null default 45,
  ui_style text not null default 'glass' check (ui_style in ('glass', 'solid')),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "Users can manage own user_preferences" on public.user_preferences;
create policy "Users can manage own user_preferences"
  on public.user_preferences
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Custom Workout Profiles / Routines (e.g., "Push Day", "Quick Cardio")
create table if not exists public.workout_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  focus_area text not null default 'Full Body',
  description text,
  color text not null default '#2F9D8E',
  estimated_minutes integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workout_profiles enable row level security;

drop policy if exists "Users can manage own workout_profiles" on public.workout_profiles;
create policy "Users can manage own workout_profiles"
  on public.workout_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_workout_profiles_user
  on public.workout_profiles(user_id, created_at asc);

-- 4. Exercises inside Custom Workout Profiles
-- If upgrading an existing table, run:
-- alter table public.workout_profile_exercises add column if not exists exercise_id text;
create table if not exists public.workout_profile_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.workout_profiles(id) on delete cascade,
  exercise_id text,
  exercise_name text not null,
  category text not null default 'Strength',
  equipment text not null default 'Bodyweight',
  sets integer not null default 3,
  reps text not null default '10-12',
  rest_notes text,
  source text not null default 'custom' check (source in ('library', 'scanner', 'custom')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.workout_profile_exercises enable row level security;

drop policy if exists "Users can manage own workout_profile_exercises" on public.workout_profile_exercises;
create policy "Users can manage own workout_profile_exercises"
  on public.workout_profile_exercises
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_workout_profile_exercises_profile
  on public.workout_profile_exercises(user_id, profile_id, sort_order asc);

-- 4. Completed Workout & Cardio Logs
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid references public.workout_profiles(id) on delete set null,
  title text not null,
  log_type text not null default 'workout' check (log_type in ('workout', 'cardio')),
  duration_minutes integer not null default 0,
  calories_burned integer not null default 0,
  notes text,
  completed_at timestamptz not null default now()
);

alter table public.workout_logs enable row level security;

drop policy if exists "Users can manage own workout_logs" on public.workout_logs;
create policy "Users can manage own workout_logs"
  on public.workout_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_workout_logs_user_completed
  on public.workout_logs(user_id, completed_at desc);
