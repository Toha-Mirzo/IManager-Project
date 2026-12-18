import type { Metadata } from "next";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { mondayOf } from "@/lib/logic";
import { FocusTimer } from "@/components/focus-timer";
import { Card, PageHeader, Stat } from "@/components/ui";

export const metadata: Metadata = { title: "Focus" };

export default async function FocusPage() {
  const { supabase } = await requireStudent();
  const weekStart = mondayOf(new Date());
  const [{ data: courses }, { data: open }, { data: week }, { data: doneItems }] = await Promise.all([
    supabase.from("courses").select("*").returns<Course[]>(),
    supabase.from("assessments").select("id,title,course_id").in("status", ["todo", "in_progress"]).order("due_at", { ascending: true, nullsFirst: false }).limit(50).returns<Pick<Assessment, "id" | "title" | "course_id">[]>(),
    supabase.from("focus_sessions").select("minutes").gte("started_at", weekStart.toISOString()),
    supabase.from("assessments").select("id,est_hours").eq("status", "done").not("est_hours", "is", null),
  ]);
  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));
  const options = (open ?? []).map((a) => {
    const c = a.course_id ? courseMap.get(a.course_id) : undefined;
    return { id: a.id, label: c ? `${c.code || c.name} · ${a.title}` : a.title };
  });
  const weekMinutes = (week ?? []).reduce((s, f) => s + (f.minutes ?? 0), 0);

  // Estimate accuracy on finished items that had an estimate and logged time.
  let ratio: number | null = null;
  const ids = (doneItems ?? []).map((d) => d.id);
  if (ids.length) {
    const { data: logged } = await supabase.from("focus_sessions").select("assessment_id,minutes").in("assessment_id", ids);
    const spent = new Map<string, number>();
    (logged ?? []).forEach((l) => spent.set(l.assessment_id, (spent.get(l.assessment_id) ?? 0) + (l.minutes ?? 0)));
    let est = 0;
    let act = 0;
    (doneItems ?? []).forEach((d) => {
      const m = spent.get(d.id);
      if (m) {
        est += Number(d.est_hours) * 60;
        act += m;
      }
    });
    if (est > 0) ratio = act / est;
  }

  return (
    <>
      <PageHeader title="Focus" subtitle="One task, one timer. Real time logged makes your plans honest." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FocusTimer options={options} />
        </div>
        <div className="space-y-3">
          <Stat label="This week" value={`${Math.round(weekMinutes / 6) / 10} h`} hint="focused time" />
          <Stat
            label="Your time multiplier"
            value={ratio === null ? "—" : `×${ratio.toFixed(1)}`}
            hint={ratio === null ? "Finish a task with an estimate and logged time" : ratio > 1.1 ? "Tasks take longer than you think. Pad your estimates." : "Your estimates are realistic."}
          />
          <Card>
            <p className="text-sm text-slate-600">
              <strong>Can&apos;t start?</strong> Pick 10 minutes and only do the task&apos;s first step. Most of the time you&apos;ll keep going.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
