import type { Metadata } from "next";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { addAssessment } from "@/lib/actions";
import { isoDate, mondayOf } from "@/lib/logic";
import { AssessmentRow } from "@/components/assessment-row";
import { AssessmentFields } from "@/components/assessment-form";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Deadlines" };

function weekLabel(key: string, thisWeek: string) {
  if (key === "none") return "No due date";
  if (key === "past") return "Past due date";
  if (key === thisWeek) return "This week";
  const next = new Date(thisWeek);
  next.setUTCDate(next.getUTCDate() + 7);
  if (key === isoDate(next)) return "Next week";
  return "Week of " + new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(key));
}

export default async function DeadlinesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const showDone = sp.show === "done";
  const { supabase, profile } = await requireStudent();
  const [{ data: courses }, { data: items }] = await Promise.all([
    supabase.from("courses").select("*").order("created_at").returns<Course[]>(),
    supabase
      .from("assessments")
      .select("*")
      .in("status", showDone ? ["done", "skipped"] : ["todo", "in_progress"])
      .order("due_at", { ascending: true, nullsFirst: false })
      .returns<Assessment[]>(),
  ]);
  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));
  const now = new Date();
  const thisWeek = isoDate(mondayOf(now));

  const groups = new Map<string, Assessment[]>();
  for (const a of items ?? []) {
    let key = "none";
    if (a.due_at) {
      const wk = isoDate(mondayOf(new Date(a.due_at)));
      key = wk < thisWeek && !showDone ? "past" : wk;
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  const order = [...groups.keys()].sort((a, b) => {
    const rank = (k: string) => (k === "past" ? "0" : k === "none" ? "9" : "1" + k);
    return rank(a).localeCompare(rank(b));
  });

  return (
    <>
      <PageHeader
        title="Deadlines"
        subtitle="Everything due, from every course, in one list."
        action={
          <a href={showDone ? "/deadlines" : "/deadlines?show=done"} className="text-sm font-semibold text-indigo-600">
            {showDone ? "Show open" : "Show finished"}
          </a>
        }
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {order.length === 0 && <EmptyState title={showDone ? "Nothing finished yet" : "No open deadlines"} text="Add one with the form, or from a course page." />}
          {order.map((k) => (
            <Card key={k}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{weekLabel(k, thisWeek)}</h2>
              <ul className="divide-y divide-slate-100">
                {groups.get(k)!.map((a) => (
                  <AssessmentRow key={a.id} a={a} course={a.course_id ? courseMap.get(a.course_id) : undefined} tz={profile.timezone} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <Card className="h-fit lg:col-span-2">
          <h2 className="mb-4 font-semibold text-slate-900">Add a deadline</h2>
          <form action={addAssessment}>
            <AssessmentFields courses={courses ?? []} />
          </form>
        </Card>
      </div>
    </>
  );
}
