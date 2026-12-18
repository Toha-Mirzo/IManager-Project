import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { addAssessment, addClassSession, deleteClassSession, deleteCourse, saveScore, updateCourse } from "@/lib/actions";
import { IIUM_SCALE, courseProgress, letterForPct, minPctForLetter, neededOnRemaining } from "@/lib/logic";
import { AssessmentRow } from "@/components/assessment-row";
import { AssessmentFields } from "@/components/assessment-form";
import { Card, Notice, PageHeader, Stat, btnSmallCls, inputCls, labelCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmButton } from "@/components/confirm-button";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStudent();
  const [{ data: course }, { data: sessions }, { data: items }, { data: all }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>(),
    supabase.from("class_sessions").select("*").eq("course_id", id).order("weekday").order("start_time"),
    supabase.from("assessments").select("*").eq("course_id", id).order("due_at", { ascending: true, nullsFirst: false }).returns<Assessment[]>(),
    supabase.from("courses").select("*").returns<Course[]>(),
  ]);
  if (!course) notFound();
  const list = items ?? [];
  const graded = list.filter((a) => a.weight_pct !== null && a.type !== "lecture" && a.type !== "reading");
  const prog = courseProgress(graded);
  const targetPct = course.target_grade ? minPctForLetter(course.target_grade) : null;
  const needed = targetPct !== null ? neededOnRemaining(prog.earned, prog.remainingWeight, targetPct) : null;

  return (
    <>
      <Link href="/courses" className="text-sm text-slate-500 hover:text-slate-800">← Courses</Link>
      <div className="mt-2">
        <PageHeader title={course.name} subtitle={[course.code, `${course.credit_hours} credits`, course.lecturer].filter(Boolean).join(" · ")} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Current mark" value={prog.currentPct !== null ? `${Math.round(prog.currentPct)}%` : "—"} hint={prog.currentPct !== null ? `Grade ${letterForPct(prog.currentPct).letter} so far` : "Add marks below"} />
        <Stat label="Secured" value={`${Math.round(prog.earned * 10) / 10} / 100`} hint={`${prog.gradedWeight}% of course graded`} />
        <Stat label="Target" value={course.target_grade ?? "—"} hint={targetPct !== null ? `${targetPct}% or more` : "Set it below"} />
        <Stat
          label="Needed on the rest"
          value={needed === null ? "—" : needed <= 0 ? "Secured" : needed > 100 ? "Out of reach" : `${Math.ceil(needed)}%`}
          hint={needed === null ? "Needs a target and weights" : `average on remaining ${prog.remainingWeight}%`}
        />
      </div>
      {prog.totalWeight > 0 && Math.abs(prog.totalWeight - 100) > 0.5 && (
        <div className="mt-3">
          <Notice kind="warn">The weights you&apos;ve entered add up to {prog.totalWeight}%, not 100%. Check the course outline so the grade maths is right.</Notice>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <h2 className="font-semibold text-slate-900">Assessments and deadlines</h2>
            {list.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Nothing yet. Add items from the course outline: quizzes, assignments, midterm, final.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {list.map((a) => (
                  <div key={a.id}>
                    <AssessmentRow a={a} tz={profile.timezone} showFirstStep={false} />
                    {a.weight_pct !== null && (
                      <form action={saveScore} className="-mt-1 mb-3 ml-8 flex items-center gap-2">
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <label className="text-xs text-slate-500" htmlFor={`s-${a.id}`}>Mark %</label>
                        <input id={`s-${a.id}`} name="score_pct" type="number" min={0} max={100} step={0.1} defaultValue={a.score_pct ?? ""} className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm" />
                        <button className={btnSmallCls}>Save</button>
                      </form>
                    )}
                  </div>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-slate-900">Add an assessment</h2>
            <form action={addAssessment}>
              <AssessmentFields courses={all ?? []} defaults={{ course_id: course.id }} />
            </form>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="font-semibold text-slate-900">Class times</h2>
            <ul className="mt-2 space-y-2">
              {(sessions ?? []).map((s) => (
                <li key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <span>
                    <strong>{DAYS[s.weekday]}</strong> {String(s.start_time).slice(0, 5)}–{String(s.end_time).slice(0, 5)}
                    {s.location ? ` · ${s.location}` : ""}
                  </span>
                  <form action={deleteClassSession}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="course_id" value={course.id} />
                    <button className="text-xs text-slate-400 hover:text-rose-600">Remove</button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addClassSession} className="mt-4 space-y-3">
              <input type="hidden" name="course_id" value={course.id} />
              <select name="weekday" className={inputCls} defaultValue="1">
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input name="start_time" type="time" required className={inputCls} aria-label="Start time" />
                <input name="end_time" type="time" required className={inputCls} aria-label="End time" />
              </div>
              <input name="location" placeholder="Room (optional)" className={inputCls} />
              <SubmitButton className={`${btnSmallCls} w-full py-2`}>Add class time</SubmitButton>
            </form>
          </Card>

          <Card>
            <h2 className="font-semibold text-slate-900">Course details</h2>
            <form action={updateCourse} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={course.id} />
              <div>
                <label className={labelCls}>Name</label>
                <input name="name" defaultValue={course.name} required className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Code</label>
                  <input name="code" defaultValue={course.code ?? ""} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Credits</label>
                  <input name="credit_hours" type="number" step={0.5} defaultValue={course.credit_hours} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Lecturer</label>
                <input name="lecturer" defaultValue={course.lecturer ?? ""} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Target grade</label>
                  <select name="target_grade" defaultValue={course.target_grade ?? ""} className={inputCls}>
                    <option value="">Not set</option>
                    {IIUM_SCALE.map((g) => <option key={g.letter} value={g.letter}>{g.letter}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Official grade</label>
                  <select name="final_grade" defaultValue={course.final_grade ?? ""} className={inputCls}>
                    <option value="">Not out yet</option>
                    {IIUM_SCALE.map((g) => <option key={g.letter} value={g.letter}>{g.letter}</option>)}
                  </select>
                </div>
              </div>
              <SubmitButton className={`${btnSmallCls} w-full py-2`}>Save details</SubmitButton>
            </form>
            <form action={deleteCourse} className="mt-4 border-t border-slate-100 pt-4">
              <input type="hidden" name="id" value={course.id} />
              <ConfirmButton message="Delete this course and all its deadlines? This cannot be undone." className="text-sm text-rose-600 hover:text-rose-800">Delete this course and its deadlines</ConfirmButton>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
