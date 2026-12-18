import Link from "next/link";
import type { Metadata } from "next";
import { requireStudent, getCurrentSemester, type Assessment, type Course, TYPE_LABEL } from "@/lib/data";
import { addBacklogBatch, generatePlan, setTriage } from "@/lib/actions";
import { hoursFor, isoDate, mondayOf, suggestTriage, weeksBetween, type Triage } from "@/lib/logic";
import { dueLabel } from "@/components/assessment-row";
import { Badge, Card, Notice, PageHeader, inputCls, labelCls, btnCls, btnGhostCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Catch-up" };

const STEPS = [
  { key: "dump", label: "1. Dump it all" },
  { key: "triage", label: "2. Triage" },
  { key: "hours", label: "3. Reality check" },
  { key: "plan", label: "4. Your plan" },
];

const TRIAGE: { key: Triage; label: string; help: string; cls: string }[] = [
  { key: "must", label: "Must", help: "Do it properly", cls: "bg-indigo-600 text-white border-indigo-600" },
  { key: "should", label: "Should", help: "Do it if it fits", cls: "bg-sky-600 text-white border-sky-600" },
  { key: "minimum", label: "Minimum", help: "Quick version only", cls: "bg-amber-500 text-white border-amber-500" },
  { key: "skip", label: "Skip", help: "Let it go", cls: "bg-slate-500 text-white border-slate-500" },
];

export default async function CatchUpPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const step = STEPS.some((s) => s.key === sp.step) ? sp.step! : "dump";
  const { supabase, profile } = await requireStudent();
  const [{ data: courses }, { data: open }, semester] = await Promise.all([
    supabase.from("courses").select("*").order("created_at").returns<Course[]>(),
    supabase.from("assessments").select("*").in("status", ["todo", "in_progress"]).order("due_at", { ascending: true, nullsFirst: false }).returns<Assessment[]>(),
    getCurrentSemester(supabase),
  ]);
  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));
  const items = open ?? [];
  const now = new Date();
  const withTriage = items.map((a) => ({ ...a, triage: (a.triage ?? suggestTriage(a, now)) as Triage }));
  const backlogCount = items.filter((a) => a.is_backlog).length;
  const totalHours = withTriage.reduce((s, a) => s + hoursFor(a), 0);
  const weeksLeft = semester ? Math.min(20, weeksBetween(now, new Date(semester.end_date + "T23:59:59Z"))) : 6;
  const capacity = (profile.weekly_study_hours ?? 10) * weeksLeft;
  const tz = profile.timezone;

  return (
    <>
      <PageHeader title="Catch-up plan" subtitle="Behind? That's normal. Let's turn the pile into a plan you can actually follow." />

      <nav className="mb-6 flex gap-2 overflow-x-auto">
        {STEPS.map((s) => (
          <Link
            key={s.key}
            href={`/catch-up?step=${s.key}`}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${step === s.key ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      {step === "dump" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <h2 className="font-semibold text-slate-900">Write down everything you&apos;re behind on</h2>
            <p className="mt-1 text-sm text-slate-500">
              One item per line. Missed lectures, unread chapters, unfinished tutorials. Don&apos;t sort or judge yet: getting it out of your head is the first win.
            </p>
            <form action={addBacklogBatch} className="mt-4 space-y-3">
              <textarea name="lines" rows={8} required placeholder={"Week 3 lecture: Motivation theories\nChapter 4 reading\nTutorial 2 questions"} className={inputCls} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="course_id">Course</label>
                  <select id="course_id" name="course_id" className={inputCls}>
                    <option value="">No course</option>
                    {(courses ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.code || c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="type">They are mostly</label>
                  <select id="type" name="type" className={inputCls} defaultValue="lecture">
                    {Object.entries(TYPE_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              <SubmitButton>Add to my list</SubmitButton>
            </form>
          </Card>
          <Card className="h-fit lg:col-span-2">
            <p className="text-3xl font-bold text-slate-900">{items.length}</p>
            <p className="text-sm text-slate-500">open items in total ({backlogCount} from catch-up, the rest from your deadlines)</p>
            <p className="mt-3 text-sm text-slate-500">Assignments with dates and weights? Add them in <Link href="/deadlines" className="font-semibold text-indigo-600">Deadlines</Link> so the plan knows what counts most.</p>
            <Link href="/catch-up?step=triage" className={`${btnCls} mt-4 w-full`}>Next: triage</Link>
          </Card>
        </div>
      )}

      {step === "triage" && (
        <>
          <Notice kind="info">
            We suggested a level for each item from its weight, type and date. Change any you disagree with. <strong>Choosing &quot;Minimum&quot; or &quot;Skip&quot; is a smart decision, not failure</strong>: your time goes where marks are.
          </Notice>
          <Card className="mt-4">
            {withTriage.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Nothing to triage. Add items in step 1.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {withTriage.map((a) => {
                  const c = a.course_id ? courseMap.get(a.course_id) : undefined;
                  const due = dueLabel(a.due_at, tz);
                  return (
                    <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">{a.title}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {c && <Badge>{c.code || c.name}</Badge>}
                          <Badge tone={due.tone}>{due.text}</Badge>
                          {a.weight_pct !== null && <Badge tone="indigo">{a.weight_pct}%</Badge>}
                          <Badge>{hoursFor(a)} h</Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {TRIAGE.map((t) => (
                          <form key={t.key} action={setTriage}>
                            <input type="hidden" name="id" value={a.id} />
                            <input type="hidden" name="triage" value={t.key} />
                            <button
                              title={t.help}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${a.triage === t.key ? t.cls : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
                            >
                              {t.label}
                            </button>
                          </form>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <div className="mt-4 flex justify-end">
            <Link href="/catch-up?step=hours" className={btnCls}>Next: reality check</Link>
          </div>
        </>
      )}

      {step === "hours" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="font-semibold text-slate-900">Does it fit?</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Work after triage</dt><dd className="font-semibold">{Math.round(totalHours * 10) / 10} h</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Weeks left this semester</dt><dd className="font-semibold">{weeksLeft}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Your hours available</dt><dd className="font-semibold">{capacity} h</dd></div>
            </dl>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full ${totalHours > capacity ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, (totalHours / Math.max(1, capacity)) * 100)}%` }} />
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {totalHours > capacity
                ? `About ${Math.round(totalHours - capacity)} h more than you have. Go back and move a few low-weight items to Minimum or Skip, or add hours.`
                : "It fits. Build the plan and start with this week's first item."}
            </p>
          </Card>
          <Card>
            <h2 className="font-semibold text-slate-900">Build my plan</h2>
            <form action={generatePlan} className="mt-4 space-y-4">
              <div>
                <label className={labelCls} htmlFor="weekly_study_hours">Hours per week I can study</label>
                <input id="weekly_study_hours" name="weekly_study_hours" type="number" min={1} max={80} step={0.5} defaultValue={profile.weekly_study_hours ?? 10} className={inputCls} />
              </div>
              <SubmitButton pendingText="Planning…">Build my week-by-week plan</SubmitButton>
            </form>
            <Link href="/catch-up?step=triage" className={`${btnGhostCls} mt-3`}>Back to triage</Link>
          </Card>
        </div>
      )}

      {step === "plan" && <PlanView items={withTriage} courseMap={courseMap} capacity={profile.weekly_study_hours ?? 10} />}
    </>
  );
}

function PlanView({ items, courseMap, capacity }: { items: (Assessment & { triage: Triage })[]; courseMap: Map<string, Course>; capacity: number }) {
  const planned = items.filter((a) => a.planned_week);
  if (planned.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-slate-500">No plan yet. Do the reality check and press &quot;Build my plan&quot;.</p>
        <div className="text-center"><Link href="/catch-up?step=hours" className={btnCls}>Go to reality check</Link></div>
      </Card>
    );
  }
  const thisWeek = isoDate(mondayOf(new Date()));
  const weeks = [...new Set(planned.map((a) => a.planned_week!))].sort().filter((w) => w >= thisWeek || planned.some((a) => a.planned_week === w));
  return (
    <div className="space-y-4">
      {weeks.map((w) => {
        const list = planned.filter((a) => a.planned_week === w);
        const hours = list.reduce((s, a) => s + hoursFor(a), 0);
        const label = w === thisWeek ? "This week" : "Week of " + new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(w));
        return (
          <Card key={w}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">{label}</h2>
              <span className={`text-sm font-semibold ${hours > capacity ? "text-amber-600" : "text-slate-500"}`}>{Math.round(hours * 10) / 10} / {capacity} h</span>
            </div>
            <ul className="mt-2 divide-y divide-slate-100">
              {list.map((a) => {
                const c = a.course_id ? courseMap.get(a.course_id) : undefined;
                return (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link href={`/deadlines/${a.id}`} className="min-w-0 flex-1 truncate font-medium text-slate-800 hover:text-indigo-700">{a.title}</Link>
                    {c && <span className="hidden text-xs text-slate-500 sm:inline">{c.code || c.name}</span>}
                    <Badge tone={a.triage === "must" ? "indigo" : a.triage === "minimum" ? "amber" : "sky"}>{a.triage}</Badge>
                    <span className="w-12 text-right text-slate-500">{hoursFor(a)} h</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
      <p className="text-sm text-slate-500">Fell behind again? No problem: go back to step 3 and rebuild. Re-planning is part of the plan.</p>
    </div>
  );
}
