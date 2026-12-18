import Link from "next/link";
import type { Metadata } from "next";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { savePrior } from "@/lib/actions";
import { combinedCgpa, courseProgress, gpa, letterForPct, pointsForLetter, standing } from "@/lib/logic";
import { Card, EmptyState, Notice, PageHeader, Stat, inputCls, labelCls, btnSmallCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Grades & CGPA" };

export default async function GradesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireStudent();
  const [{ data: courses }, { data: items }] = await Promise.all([
    supabase.from("courses").select("*").order("created_at").returns<Course[]>(),
    supabase.from("assessments").select("course_id,weight_pct,score_pct,type").returns<Pick<Assessment, "course_id" | "weight_pct" | "score_pct" | "type">[]>(),
  ]);
  const list = courses ?? [];

  const rows = list.map((c) => {
    const mine = (items ?? []).filter((a) => a.course_id === c.id && a.weight_pct !== null);
    const prog = courseProgress(mine);
    let source: "official" | "current" | "target" | "none" = "none";
    let letter: string | null = null;
    if (c.final_grade) { letter = c.final_grade; source = "official"; }
    else if (prog.currentPct !== null) { letter = letterForPct(prog.currentPct).letter; source = "current"; }
    else if (c.target_grade) { letter = c.target_grade; source = "target"; }
    return { c, prog, letter, source, points: letter ? pointsForLetter(letter) : null };
  });

  const semGpa = gpa(rows.map((r) => ({ credit_hours: r.c.credit_hours, points: r.points })));
  const prior = profile.prior_cgpa ?? null;
  const priorCredits = profile.prior_credits ?? null;
  const cgpa = combinedCgpa(prior, priorCredits, rows.map((r) => ({ credit_hours: r.c.credit_hours, points: r.points })));
  const st = standing(cgpa);
  const semCredits = rows.reduce((s, r) => s + Number(r.c.credit_hours), 0);
  const target = profile.target_cgpa ?? null;
  let neededSemGpa: number | null = null;
  if (target !== null && semCredits > 0) {
    const pc = prior !== null && priorCredits ? priorCredits : 0;
    neededSemGpa = (target * (pc + semCredits) - (prior ?? 0) * pc) / semCredits;
  }

  const toneCls = { neutral: "text-slate-700", danger: "text-rose-700", warn: "text-amber-700", good: "text-emerald-700", great: "text-indigo-700" }[st.tone];

  return (
    <>
      <PageHeader title="Grades & CGPA" subtitle="IIUM scale. Forecast uses official grades first, then your current marks, then your targets." />
      {sp.error && <div className="mb-4"><Notice kind="error">{sp.error}</Notice></div>}

      {list.length === 0 ? (
        <EmptyState title="No courses yet" text="Add your courses and their credit hours to see your CGPA forecast." href="/courses" cta="Add courses" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Semester GPA" value={semGpa !== null ? semGpa.toFixed(2) : "—"} hint="forecast" />
            <Stat label="CGPA" value={cgpa !== null ? cgpa.toFixed(2) : "—"} hint={prior !== null ? "including past semesters" : "add past CGPA below"} />
            <Stat label="Credits" value={semCredits} hint="this semester" />
            <Stat
              label="Needed this sem"
              value={neededSemGpa === null ? "—" : neededSemGpa > 4 ? "Over 4.00" : Math.max(0, neededSemGpa).toFixed(2)}
              hint={target !== null ? `to reach CGPA ${target.toFixed(2)}` : "set a target CGPA"}
            />
          </div>

          <Card>
            <p className={`text-sm font-semibold ${toneCls}`}>{st.label}</p>
            {(st.tone === "warn" || st.tone === "danger") && (
              <p className="mt-1 text-sm text-slate-600">
                Below 2.00 means probation at IIUM. Look at the course table: the course with the most credits and the lowest mark usually gains the most from extra effort. Then use{" "}
                <Link href="/catch-up" className="font-semibold text-indigo-600">Catch-up</Link> to make room for it.
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-slate-900">Courses</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Course</th>
                    <th className="py-2 pr-3">Credits</th>
                    <th className="py-2 pr-3">Current</th>
                    <th className="py-2 pr-3">Counted as</th>
                    <th className="py-2">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.c.id}>
                      <td className="py-2 pr-3"><Link href={`/courses/${r.c.id}`} className="font-medium text-slate-900 hover:text-indigo-700">{r.c.code || r.c.name}</Link></td>
                      <td className="py-2 pr-3">{r.c.credit_hours}</td>
                      <td className="py-2 pr-3">{r.prog.currentPct !== null ? `${Math.round(r.prog.currentPct)}%` : "—"}</td>
                      <td className="py-2 pr-3">
                        {r.letter ?? "—"} <span className="text-xs text-slate-400">{r.source === "none" ? "" : `(${r.source})`}</span>
                      </td>
                      <td className="py-2">{r.points !== null ? r.points.toFixed(2) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold text-slate-900">Past semesters and target</h2>
            <form action={savePrior} className="mt-4 grid gap-3 sm:grid-cols-4 sm:items-end">
              <div>
                <label className={labelCls} htmlFor="prior_cgpa">CGPA so far</label>
                <input id="prior_cgpa" name="prior_cgpa" type="number" min={0} max={4} step={0.01} defaultValue={prior ?? ""} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="prior_credits">Credits completed</label>
                <input id="prior_credits" name="prior_credits" type="number" min={0} step={0.5} defaultValue={priorCredits ?? ""} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="target_cgpa">Target CGPA</label>
                <input id="target_cgpa" name="target_cgpa" type="number" min={0} max={4} step={0.01} defaultValue={target ?? ""} className={inputCls} />
              </div>
              <SubmitButton className={`${btnSmallCls} py-2.5`}>Save</SubmitButton>
            </form>
            <p className="mt-3 text-xs text-slate-500">First semester? Leave the first two empty. Grade scale from IIUM SAPER 2021; confirm with AMAD if in doubt.</p>
          </Card>
        </div>
      )}
    </>
  );
}
