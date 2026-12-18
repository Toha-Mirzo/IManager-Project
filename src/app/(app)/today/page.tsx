import Link from "next/link";
import type { Metadata } from "next";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { hoursFor, isoDate, mondayOf } from "@/lib/logic";
import { AssessmentRow } from "@/components/assessment-row";
import { Card, EmptyState, Notice, PageHeader, Stat, btnGhostCls } from "@/components/ui";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const { supabase, profile } = await requireStudent();
  const tz = profile.timezone;
  const now = new Date();
  const weekStart = mondayOf(now);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  const in7 = new Date(now.getTime() + 7 * 86_400_000);

  const [{ data: courses }, { data: open }, { data: focus }, { data: doneThisWeek }, { data: drop }] = await Promise.all([
    supabase.from("courses").select("*").returns<Course[]>(),
    supabase.from("assessments").select("*").in("status", ["todo", "in_progress"]).order("due_at", { ascending: true, nullsFirst: false }).returns<Assessment[]>(),
    supabase.from("focus_sessions").select("started_at,minutes").gte("started_at", weekStart.toISOString()),
    supabase.from("assessments").select("completed_at").eq("status", "done").gte("completed_at", weekStart.toISOString()),
    supabase.from("study_drops").select("id,week,title").order("published_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));
  const items = open ?? [];
  const thisWeekKey = isoDate(weekStart);

  const dueSoon = items.filter((a) => a.due_at && new Date(a.due_at) <= in7);
  const plannedNow = items.filter((a) => a.planned_week === thisWeekKey && !dueSoon.includes(a));
  const focusList = [...dueSoon, ...plannedNow];

  const hoursThisWeek = items
    .filter((a) => (a.due_at && new Date(a.due_at) < weekEnd) || a.planned_week === thisWeekKey)
    .reduce((s, a) => s + hoursFor({ type: a.type, est_hours: a.est_hours, triage: a.triage }), 0);
  const capacity = profile.weekly_study_hours ?? 10;
  const crunch = hoursThisWeek > capacity;

  const focusMinutes = (focus ?? []).reduce((s, f) => s + (f.minutes ?? 0), 0);
  const activeDays = new Set<string>();
  const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso));
  (focus ?? []).forEach((f) => activeDays.add(dayKey(f.started_at)));
  (doneThisWeek ?? []).forEach((d) => d.completed_at && activeDays.add(dayKey(d.completed_at)));

  const firstName = (profile.full_name ?? "").split(" ")[0];
  const hello = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(now);

  return (
    <>
      <PageHeader title={firstName ? `Hi ${firstName}` : "Today"} subtitle={hello} />

      {(courses ?? []).length === 0 ? (
        <EmptyState title="Start by adding your courses" text="Add the courses you're taking this semester. Everything else builds on them." href="/courses" cta="Add courses" />
      ) : (
        <div className="space-y-6">
          {crunch && (
            <Notice kind="warn">
              <strong>Heavy week ahead.</strong> About {Math.round(hoursThisWeek)} h of work is due or planned this week, but you have {capacity} h. Open{" "}
              <Link href="/catch-up" className="font-semibold underline">Catch-up</Link> to decide what gets the minimum.
            </Notice>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Due in 7 days" value={dueSoon.length} />
            <Stat label="Work this week" value={`${Math.round(hoursThisWeek)} h`} hint={`of ${capacity} h available`} />
            <Stat label="Focused" value={`${Math.round(focusMinutes / 6) / 10} h`} hint="this week" />
            <Stat label="Active days" value={`${activeDays.size} of 7`} hint="never miss twice" />
          </div>

          <Card>
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Your next steps</h2>
              <Link href="/deadlines" className="text-sm font-semibold text-indigo-600">All deadlines</Link>
            </div>
            {focusList.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Nothing due this week. Good time to get ahead, or rest.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {focusList.slice(0, 8).map((a) => (
                  <AssessmentRow key={a.id} a={a} course={a.course_id ? courseMap.get(a.course_id) : undefined} tz={tz} />
                ))}
              </ul>
            )}
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <h2 className="font-semibold text-slate-900">Start a focus block</h2>
              <p className="mt-1 text-sm text-slate-500">25 minutes on one thing. The timer logs real time so your estimates get better.</p>
              <Link href="/focus" className={`${btnGhostCls} mt-4`}>Open focus timer</Link>
            </Card>
            {drop && (
              <Card>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Study Drop · Week {drop.week}</p>
                <h2 className="mt-1 font-semibold text-slate-900">{drop.title}</h2>
                <Link href="/drops" className={`${btnGhostCls} mt-4`}>Read it (3 min)</Link>
              </Card>
            )}
          </div>
        </div>
      )}
    </>
  );
}
