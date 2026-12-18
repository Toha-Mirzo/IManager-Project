"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent, getCurrentSemester, COURSE_COLORS } from "@/lib/data";
import { localInputToIso, suggestTriage, buildPlan, weeksBetween, type PlanItem } from "@/lib/logic";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function refreshAll() {
  for (const p of ["/today", "/deadlines", "/catch-up", "/courses", "/grades", "/focus", "/review", "/timetable"]) revalidatePath(p);
}

// ---------- Onboarding & settings ----------

export async function saveOnboarding(formData: FormData) {
  const { supabase, user } = await requireStudent({ allowNotOnboarded: true });
  const fullName = str(formData, "full_name");
  const semName = str(formData, "semester_name") || "Current semester";
  const start = str(formData, "start_date");
  const end = str(formData, "end_date");
  const hours = num(formData, "weekly_study_hours");
  const tz = str(formData, "timezone") || "Asia/Kuala_Lumpur";

  if (!start || !end || end <= start) redirect("/onboarding?error=" + encodeURIComponent("Please give the semester start and end dates (end after start)."));

  const weeks = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / (7 * 86_400_000)));
  await supabase.from("semesters").update({ is_current: false }).eq("user_id", user.id);
  const { error: semErr } = await supabase
    .from("semesters")
    .insert({ name: semName, start_date: start, end_date: end, weeks, is_current: true });
  if (semErr) redirect("/onboarding?error=" + encodeURIComponent(semErr.message));

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName || null, weekly_study_hours: hours, timezone: tz, university: "IIUM", onboarded: true })
    .eq("id", user.id);
  if (error) redirect("/onboarding?error=" + encodeURIComponent(error.message));
  redirect("/courses?welcome=1");
}

export async function saveSettings(formData: FormData) {
  const { supabase, user } = await requireStudent();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: str(formData, "full_name") || null,
      weekly_study_hours: num(formData, "weekly_study_hours"),
      timezone: str(formData, "timezone") || "Asia/Kuala_Lumpur",
    })
    .eq("id", user.id);
  if (error) redirect("/settings?error=" + encodeURIComponent(error.message));
  refreshAll();
  redirect("/settings?saved=1");
}

// ---------- Courses & timetable ----------

export async function addCourse(formData: FormData) {
  const { supabase } = await requireStudent();
  const semester = await getCurrentSemester(supabase);
  const { count } = await supabase.from("courses").select("id", { count: "exact", head: true });
  const name = str(formData, "name");
  if (!name) return;
  await supabase.from("courses").insert({
    semester_id: semester?.id ?? null,
    code: str(formData, "code") || null,
    name,
    credit_hours: num(formData, "credit_hours") ?? 3,
    lecturer: str(formData, "lecturer") || null,
    target_grade: str(formData, "target_grade") || null,
    color: COURSE_COLORS[(count ?? 0) % COURSE_COLORS.length],
  });
  refreshAll();
}

export async function updateCourse(formData: FormData) {
  const { supabase } = await requireStudent();
  const id = str(formData, "id");
  await supabase
    .from("courses")
    .update({
      code: str(formData, "code") || null,
      name: str(formData, "name"),
      credit_hours: num(formData, "credit_hours") ?? 3,
      lecturer: str(formData, "lecturer") || null,
      target_grade: str(formData, "target_grade") || null,
      final_grade: str(formData, "final_grade") || null,
    })
    .eq("id", id);
  refreshAll();
  revalidatePath(`/courses/${id}`);
}

export async function deleteCourse(formData: FormData) {
  const { supabase } = await requireStudent();
  await supabase.from("courses").delete().eq("id", str(formData, "id"));
  refreshAll();
  redirect("/courses");
}

export async function addClassSession(formData: FormData) {
  const { supabase } = await requireStudent();
  const courseId = str(formData, "course_id");
  const start = str(formData, "start_time");
  const end = str(formData, "end_time");
  if (!courseId || !start || !end) return;
  await supabase.from("class_sessions").insert({
    course_id: courseId,
    weekday: Number(str(formData, "weekday")),
    start_time: start,
    end_time: end,
    location: str(formData, "location") || null,
  });
  refreshAll();
  revalidatePath(`/courses/${courseId}`);
}

export async function deleteClassSession(formData: FormData) {
  const { supabase } = await requireStudent();
  await supabase.from("class_sessions").delete().eq("id", str(formData, "id"));
  refreshAll();
  revalidatePath(`/courses/${str(formData, "course_id")}`);
}

// ---------- Assessments ----------

export async function addAssessment(formData: FormData) {
  const { supabase, profile } = await requireStudent();
  const title = str(formData, "title");
  if (!title) return;
  const isBacklog = str(formData, "is_backlog") === "1";
  const type = str(formData, "type") || "assignment";
  const due = localInputToIso(str(formData, "due_at"), profile.timezone);
  const weight = num(formData, "weight_pct");
  await supabase.from("assessments").insert({
    course_id: str(formData, "course_id") || null,
    type,
    title,
    due_at: due,
    weight_pct: weight,
    est_hours: num(formData, "est_hours"),
    start_slot: localInputToIso(str(formData, "start_slot"), profile.timezone),
    first_step: str(formData, "first_step") || null,
    is_backlog: isBacklog,
    triage: isBacklog ? suggestTriage({ type, weight_pct: weight, due_at: due }, new Date()) : null,
  });
  refreshAll();
  const courseId = str(formData, "course_id");
  if (courseId) revalidatePath(`/courses/${courseId}`);
}

/** Quick add of many backlog lines at once (catch-up step 1). */
export async function addBacklogBatch(formData: FormData) {
  const { supabase } = await requireStudent();
  const courseId = str(formData, "course_id") || null;
  const type = str(formData, "type") || "lecture";
  const lines = str(formData, "lines")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 60);
  if (lines.length === 0) return;
  await supabase.from("assessments").insert(
    lines.map((title) => ({
      course_id: courseId,
      type,
      title,
      is_backlog: true,
      triage: suggestTriage({ type, weight_pct: null, due_at: null }, new Date()),
    })),
  );
  refreshAll();
}

export async function setStatus(formData: FormData) {
  const { supabase } = await requireStudent();
  const status = str(formData, "status");
  await supabase
    .from("assessments")
    .update({ status, completed_at: status === "done" ? new Date().toISOString() : null })
    .eq("id", str(formData, "id"));
  refreshAll();
}

export async function setTriage(formData: FormData) {
  const { supabase } = await requireStudent();
  await supabase.from("assessments").update({ triage: str(formData, "triage") }).eq("id", str(formData, "id"));
  revalidatePath("/catch-up");
}

export async function updateAssessment(formData: FormData) {
  const { supabase, profile } = await requireStudent();
  const id = str(formData, "id");
  await supabase
    .from("assessments")
    .update({
      title: str(formData, "title"),
      course_id: str(formData, "course_id") || null,
      type: str(formData, "type") || "assignment",
      due_at: localInputToIso(str(formData, "due_at"), profile.timezone),
      weight_pct: num(formData, "weight_pct"),
      est_hours: num(formData, "est_hours"),
      start_slot: localInputToIso(str(formData, "start_slot"), profile.timezone),
      first_step: str(formData, "first_step") || null,
      score_pct: num(formData, "score_pct"),
    })
    .eq("id", id);
  refreshAll();
  const back = str(formData, "back");
  if (back.startsWith("/")) redirect(back);
}

export async function saveScore(formData: FormData) {
  const { supabase } = await requireStudent();
  await supabase.from("assessments").update({ score_pct: num(formData, "score_pct") }).eq("id", str(formData, "id"));
  refreshAll();
  revalidatePath(`/courses/${str(formData, "course_id")}`);
}

export async function deleteAssessment(formData: FormData) {
  const { supabase } = await requireStudent();
  await supabase.from("assessments").delete().eq("id", str(formData, "id"));
  refreshAll();
  const back = str(formData, "back");
  if (back.startsWith("/")) redirect(back);
}

// ---------- Catch-up plan ----------

export async function generatePlan(formData: FormData) {
  const { supabase, user, profile } = await requireStudent();
  const hours = num(formData, "weekly_study_hours") ?? profile.weekly_study_hours ?? 10;
  if (hours !== profile.weekly_study_hours) {
    await supabase.from("profiles").update({ weekly_study_hours: hours }).eq("id", user.id);
  }
  const semester = await getCurrentSemester(supabase);
  const now = new Date();
  const weeks = semester ? weeksBetween(now, new Date(semester.end_date + "T23:59:59Z")) : 6;

  const { data } = await supabase
    .from("assessments")
    .select("id,type,weight_pct,due_at,est_hours,triage,is_backlog,status")
    .in("status", ["todo", "in_progress"]);
  const items: PlanItem[] = (data ?? []).map((a) => ({
    id: a.id,
    type: a.type,
    weight_pct: a.weight_pct,
    due_at: a.due_at,
    est_hours: a.est_hours,
    triage: a.triage ?? suggestTriage(a, now),
  }));
  const plan = buildPlan(items, hours, now, Math.min(weeks, 20));
  await Promise.all(
    plan.assignments.map((a) => supabase.from("assessments").update({ planned_week: a.week }).eq("id", a.id)),
  );
  const skipped = items.filter((i) => i.triage === "skip").map((i) => i.id);
  if (skipped.length) await supabase.from("assessments").update({ planned_week: null }).in("id", skipped);
  refreshAll();
  redirect("/catch-up?step=plan");
}

// ---------- Focus ----------

export async function logFocus(input: { assessmentId: string | null; startedAt: string; minutes: number }) {
  const { supabase } = await requireStudent();
  if (input.minutes < 1) return { ok: false };
  const { error } = await supabase.from("focus_sessions").insert({
    assessment_id: input.assessmentId,
    started_at: input.startedAt,
    ended_at: new Date().toISOString(),
    minutes: Math.round(input.minutes),
  });
  revalidatePath("/focus");
  revalidatePath("/today");
  return { ok: !error, error: error?.message };
}

// ---------- Weekly review ----------

export async function saveReview(formData: FormData) {
  const { supabase, user } = await requireStudent();
  const weekStart = str(formData, "week_start");
  const top3 = [str(formData, "top1"), str(formData, "top2"), str(formData, "top3")].filter(Boolean);
  const { error } = await supabase.from("weekly_reviews").upsert(
    {
      user_id: user.id,
      week_start: weekStart,
      wins: str(formData, "wins") || null,
      misses: str(formData, "misses") || null,
      top3,
      days_active: num(formData, "days_active"),
    },
    { onConflict: "user_id,week_start" },
  );
  if (error) redirect("/review?error=" + encodeURIComponent(error.message));
  revalidatePath("/review");
  revalidatePath("/today");
  redirect("/review?saved=1");
}

// ---------- Grades ----------

export async function savePrior(formData: FormData) {
  const { supabase, user } = await requireStudent();
  const { error } = await supabase
    .from("profiles")
    .update({
      prior_cgpa: num(formData, "prior_cgpa"),
      prior_credits: num(formData, "prior_credits"),
      target_cgpa: num(formData, "target_cgpa"),
    })
    .eq("id", user.id);
  if (error) redirect("/grades?error=" + encodeURIComponent(error.message));
  revalidatePath("/grades");
}
