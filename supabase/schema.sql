-- Study App — Supabase schema (v1)
-- Run once: Supabase dashboard -> SQL Editor -> New query -> paste -> Run.

-- 1. Profiles (one row per user, created automatically on sign-up)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  university text not null default 'IIUM',
  timezone text not null default 'Asia/Kuala_Lumpur',
  weekly_study_hours numeric,
  prayer_anchors boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Grade scales (shared reference data, readable by everyone)
create table public.grade_scales (
  id bigint generated always as identity primary key,
  university text not null,
  letter text not null,
  min_pct numeric not null,
  max_pct numeric not null,
  points numeric not null,
  unique (university, letter)
);

insert into public.grade_scales (university, letter, min_pct, max_pct, points) values
  ('IIUM', 'A',  80, 100, 4.00),
  ('IIUM', 'A-', 75, 79.99, 3.67),
  ('IIUM', 'B+', 70, 74.99, 3.33),
  ('IIUM', 'B',  65, 69.99, 3.00),
  ('IIUM', 'B-', 60, 64.99, 2.67),
  ('IIUM', 'C+', 55, 59.99, 2.33),
  ('IIUM', 'C',  50, 54.99, 2.00),
  ('IIUM', 'D',  45, 49.99, 1.67),
  ('IIUM', 'D-', 40, 44.99, 1.33),
  ('IIUM', 'E',  35, 39.99, 1.00),
  ('IIUM', 'F',   0, 34.99, 0.00);

-- 3. Semesters
create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  start_date date not null,
  end_date date not null,
  weeks smallint not null default 14,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Courses
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  semester_id uuid references public.semesters(id) on delete cascade,
  code text,
  name text not null,
  credit_hours numeric not null default 3,
  lecturer text,
  color text,
  target_grade text,
  final_grade text,           -- filled when the official result is out
  created_at timestamptz not null default now()
);

-- 5. Weekly timetable
create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),  -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  location text
);

-- 6. Assessments (assignments, quizzes, exams, group work, backlog items)
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  course_id uuid references public.courses(id) on delete cascade,
  type text not null default 'assignment'
    check (type in ('assignment','quiz','midterm','final','group','reading','lecture','other')),
  title text not null,
  due_at timestamptz,
  weight_pct numeric check (weight_pct between 0 and 100),
  est_hours numeric,
  start_slot timestamptz,
  first_step text,
  status text not null default 'todo'
    check (status in ('todo','in_progress','done','skipped')),
  is_backlog boolean not null default false,   -- added through catch-up mode
  triage text check (triage in ('must','should','minimum','skip')),
  planned_week date,                           -- week the recovery schedule assigns it to
  score_pct numeric check (score_pct between 0 and 100),
  created_at timestamptz not null default now()
);

-- 7. Focus sessions (real time spent, for estimate-vs-actual)
create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  assessment_id uuid references public.assessments(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  minutes integer
);

-- 8. Weekly reviews
create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  week_start date not null,
  wins text,
  misses text,
  top3 text[],
  days_active smallint check (days_active between 0 and 7),
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- 9. Study Drops (weekly lessons, readable by signed-in users)
create table public.study_drops (
  id bigint generated always as identity primary key,
  week smallint not null,
  title text not null,
  body text not null,
  action text,
  published_at timestamptz
);

-- 10. Indexes
create index on public.courses (user_id);
create index on public.class_sessions (user_id);
create index on public.assessments (user_id, due_at);
create index on public.focus_sessions (user_id);
create index on public.weekly_reviews (user_id);

-- 11. Row-level security: each student sees only their own rows
alter table public.profiles        enable row level security;
alter table public.grade_scales    enable row level security;
alter table public.semesters       enable row level security;
alter table public.courses         enable row level security;
alter table public.class_sessions  enable row level security;
alter table public.assessments     enable row level security;
alter table public.focus_sessions  enable row level security;
alter table public.weekly_reviews  enable row level security;
alter table public.study_drops     enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "read grade scales" on public.grade_scales
  for select to anon, authenticated using (true);

create policy "read published drops" on public.study_drops
  for select to authenticated using (published_at is not null and published_at <= now());

create policy "own semesters" on public.semesters
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own courses" on public.courses
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own class sessions" on public.class_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own assessments" on public.assessments
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own focus sessions" on public.focus_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own weekly reviews" on public.weekly_reviews
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
