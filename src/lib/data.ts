import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  full_name: string | null;
  university: string;
  timezone: string;
  weekly_study_hours: number | null;
  onboarded: boolean;
  prior_cgpa?: number | null;
  prior_credits?: number | null;
  target_cgpa?: number | null;
};

export type Course = {
  id: string;
  semester_id: string | null;
  code: string | null;
  name: string;
  credit_hours: number;
  lecturer: string | null;
  color: string | null;
  target_grade: string | null;
  final_grade: string | null;
};

export type Assessment = {
  id: string;
  course_id: string | null;
  type: string;
  title: string;
  due_at: string | null;
  weight_pct: number | null;
  est_hours: number | null;
  start_slot: string | null;
  first_step: string | null;
  status: "todo" | "in_progress" | "done" | "skipped";
  is_backlog: boolean;
  triage: "must" | "should" | "minimum" | "skip" | null;
  planned_week: string | null;
  score_pct: number | null;
  created_at: string;
};

export type Semester = { id: string; name: string; start_date: string; end_date: string; weeks: number; is_current: boolean };

/** Loads the signed-in student. Redirects to login or onboarding when needed. */
export async function requireStudent(opts: { allowNotOnboarded?: boolean } = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
  if (!profile) {
    // Profile row is created by a database trigger; create it if the trigger was missed.
    await supabase.from("profiles").insert({ id: user.id, full_name: user.user_metadata?.full_name ?? null });
    if (!opts.allowNotOnboarded) redirect("/onboarding");
  } else if (!profile.onboarded && !opts.allowNotOnboarded) {
    redirect("/onboarding");
  }

  const p: Profile = profile ?? {
    id: user.id,
    full_name: user.user_metadata?.full_name ?? null,
    university: "IIUM",
    timezone: "Asia/Kuala_Lumpur",
    weekly_study_hours: null,
    onboarded: false,
  };
  return { supabase, user, profile: p };
}

export async function getCurrentSemester(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase
    .from("semesters")
    .select("*")
    .eq("is_current", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<Semester>();
  return data;
}

export const COURSE_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

export const TYPE_LABEL: Record<string, string> = {
  assignment: "Assignment",
  quiz: "Quiz",
  midterm: "Midterm",
  final: "Final exam",
  group: "Group work",
  reading: "Reading",
  lecture: "Missed lecture",
  other: "Other",
};
