# Study App

A web app for university students who are falling behind: a catch-up plan, every deadline in one place, grades and CGPA (IIUM scale), a focus timer, a weekly review and weekly Study Drops.

Built with Next.js 16, Tailwind CSS 4 and Supabase (auth + Postgres with row-level security).

## Setup

1. In Supabase, open **SQL Editor** and run `supabase/schema.sql`, then `supabase/migration-002.sql`.
2. Copy `.env.example` to `.env.local` (already filled with the project URL and publishable key).
3. `npm install` then `npm run dev` and open http://localhost:3000.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel.
2. Add environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. In Supabase → Authentication → URL Configuration, set **Site URL** to the Vercel address and add `https://<your-app>.vercel.app/**` to **Redirect URLs**.

## Structure

- `src/app/(auth)` – sign up, log in, password reset
- `src/app/(app)` – signed-in pages: today, catch-up, deadlines, courses, timetable, grades, focus, review, drops, settings
- `src/lib/logic.ts` – grade, CGPA, triage and planning maths (pure functions)
- `src/lib/actions.ts` – server actions that write to Supabase
- `src/proxy.ts` – refreshes the session and protects signed-in pages
