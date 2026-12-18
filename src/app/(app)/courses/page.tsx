import Link from "next/link";
import type { Metadata } from "next";
import { requireStudent, type Course, type Assessment } from "@/lib/data";
import { addCourse } from "@/lib/actions";
import { IIUM_SCALE, courseProgress, letterForPct } from "@/lib/logic";
import { Card, Notice, PageHeader, inputCls, labelCls, btnCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireStudent();
  const [{ data: courses }, { data: assessments }] = await Promise.all([
    supabase.from("courses").select("*").order("created_at").returns<Course[]>(),
    supabase.from("assessments").select("course_id,weight_pct,score_pct,status").returns<Pick<Assessment, "course_id" | "weight_pct" | "score_pct" | "status">[]>(),
  ]);
  const list = courses ?? [];

  return (
    <>
      <PageHeader title="Courses" subtitle="Everything else in the app hangs off these." />
      {sp.welcome && (
        <div className="mb-6">
          <Notice kind="info">
            <strong>Step 2 of 2:</strong> add each course you&apos;re taking. Then add class times and deadlines inside each course, or jump to{" "}
            <Link href="/catch-up" className="font-semibold underline">Catch-up</Link> if you&apos;re already behind.
          </Notice>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-3">
          {list.length === 0 && <p className="text-sm text-slate-500">No courses yet. Add your first one.</p>}
          {list.map((c) => {
            const mine = (assessments ?? []).filter((a) => a.course_id === c.id);
            const prog = courseProgress(mine);
            const open = mine.filter((a) => a.status !== "done" && a.status !== "skipped").length;
            return (
              <Link key={c.id} href={`/courses/${c.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300">
                <div className="flex items-start gap-3">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: c.color ?? "#6366f1" }} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-sm text-slate-500">
                      {[c.code, `${c.credit_hours} credits`, c.lecturer].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold text-slate-900">
                      {prog.currentPct !== null ? `${Math.round(prog.currentPct)}% · ${letterForPct(prog.currentPct).letter}` : "No marks yet"}
                    </p>
                    <p className="text-slate-500">{open} open</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-slate-900">Add a course</h2>
          <form action={addCourse} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1">
                <label className={labelCls} htmlFor="code">Code</label>
                <input id="code" name="code" placeholder="MGMT 2301" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className={labelCls} htmlFor="name">Name</label>
                <input id="name" name="name" required placeholder="Organisational Behaviour" className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="credit_hours">Credit hours</label>
                <input id="credit_hours" name="credit_hours" type="number" min={0} max={12} step={0.5} defaultValue={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="target_grade">Target grade</label>
                <select id="target_grade" name="target_grade" className={inputCls} defaultValue="">
                  <option value="">Not set</option>
                  {IIUM_SCALE.map((g) => (
                    <option key={g.letter} value={g.letter}>{g.letter}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="lecturer">Lecturer (optional)</label>
              <input id="lecturer" name="lecturer" className={inputCls} />
            </div>
            <SubmitButton className={`${btnCls} w-full`}>Add course</SubmitButton>
          </form>
        </Card>
      </div>
    </>
  );
}
