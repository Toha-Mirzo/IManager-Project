-- Study App — migration 002
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

-- Previous semesters, for the CGPA forecaster
alter table public.profiles add column if not exists prior_cgpa numeric check (prior_cgpa between 0 and 4);
alter table public.profiles add column if not exists prior_credits numeric check (prior_credits >= 0);
alter table public.profiles add column if not exists target_cgpa numeric check (target_cgpa between 0 and 4);

-- When a task was finished (for weekly consistency)
alter table public.assessments add column if not exists completed_at timestamptz;

-- First Study Drop
insert into public.study_drops (week, title, body, action, published_at) values
(1,
 'Studying is not the same as learning',
 'Rereading notes and highlighting feel productive because the material starts to look familiar. But familiar is not the same as understood. When the exam asks you to explain, compare or apply an idea, recognition is not enough.

Learning happens when your brain has to work: when you connect a new idea to something you already know, ask why it is true, or try to explain it without looking.

A simple test: close your notes and write down, in one minute, the three main ideas of today''s lecture and how they connect. If you cannot, you have studied, but you have not learned yet.',
 'After your next lecture, close your notes and write the 3 main ideas and how they connect, from memory. Then check what you missed.',
 now());
