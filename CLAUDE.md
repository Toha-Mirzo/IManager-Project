# Study App — project brief for Claude Code

Working name: Study App (final name not chosen yet).
Full research and product spec: https://claude.ai/artifact/AUJkbVv34wJzD4oAt6CmNv

## Who it is for
University students who are falling behind on lecture material, deadlines or the
syllabus, for any reason (work, family, illness, heavy load, slow start).
First market: IIUM (International Islamic University Malaysia). English only.
Free at launch; premium tiers later, so keep features cleanly separable.

## Design rules (apply to every screen)
1. Works on the student's worst day: one-tap capture, no setup walls, nothing that
   punishes missed days.
2. Shame-free: no red "overdue" counters. Show "next step" and "hours left".
3. Weekly consistency ("5 of 7 days") and "never miss twice", never fragile day streaks.
4. Every assessment has a tiny "first 10 minutes" step.
5. Mobile-first layout; it must feel good in a phone browser.

## Stack
- Next.js (App Router, TypeScript) + Tailwind CSS
- Supabase: Auth (email + password in v1, Google later) and Postgres with row-level security
- `@supabase/ssr` for server/client auth helpers
- Deploy: Vercel (Hobby plan for now), code on GitHub
- PWA later (offline copy of timetable and deadlines)

## Environment variables (.env.local)
NEXT_PUBLIC_SUPABASE_URL=https://hqsnmaauhggtynkzlgvc.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_PgnY-TbOU77p8Vx0_-HVMQ_UBqwSjVO
Never put the Supabase secret/service-role key in client code or in the repo.

## Database
Schema lives in `supabase/schema.sql` (run once in the Supabase SQL editor).
Every user table has `user_id` and an RLS policy limiting rows to `auth.uid()`.

## Version 1 scope (build in this order)
1. Auth: sign up, log in, log out, password reset; protected routes
2. Onboarding: university (IIUM preset), semester dates, weekly study hours, add courses with credit hours
3. Weekly timetable (class sessions)
4. Deadline inbox: assignment, quiz, midterm, final, group; due date, weight %, estimated hours, start slot, first step
5. Catch-up mode: backlog dump -> triage (weight, due date, dependency) -> check against weekly hours -> recovery schedule
6. Today view: due soon, today's first steps, crunch-week warning
7. Grade tracker per course by assessment weight + "marks needed in final"
8. CGPA forecaster with target, using the IIUM scale; warn early when forecast nears 2.00
9. Focus timer that logs real minutes against estimates (estimate vs actual ratio)
10. 5-minute weekly review + weekly consistency score
11. Study Drops page (weekly lesson from the `study_drops` table)

## IIUM undergraduate grade scale (SAPER 2021, Reg. 12.2 — confirm with AMAD before launch)
80-100 A 4.00 | 75-79 A- 3.67 | 70-74 B+ 3.33 | 65-69 B 3.00 | 60-64 B- 2.67 |
55-59 C+ 2.33 | 50-54 C 2.00 | 45-49 D 1.67 | 40-44 D- 1.33 | 35-39 E 1.00 | 0-34 F 0.00
- Good standing: CGPA >= 2.00
- Probation: 1.67 <= CGPA < 2.00 (max 18 credits)
- Dismissal risk: CGPA < 1.67, or not reaching 2.00 while on probation, or third probation
- Dean's List: semester GPA >= 3.50, >= 12 credits, all passed
- CGPA = sum(credit hours x grade points) / sum(credit hours)

## Working style
- Small, reviewable steps; run the app and fix errors before moving on.
- Explain choices in plain English (the owner is a business student, not a developer).
- Commit after each working feature.
