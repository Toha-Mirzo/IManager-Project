import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent, type Assessment, type Course } from "@/lib/data";
import { deleteAssessment, setStatus, updateAssessment } from "@/lib/actions";
import { isoToLocalInput } from "@/lib/logic";
import { AssessmentFields } from "@/components/assessment-form";
import { Card, PageHeader, btnGhostCls } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";

export default async function EditDeadline({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStudent();
  const tz = profile.timezone;
  const [{ data: a }, { data: courses }, { data: sessions }] = await Promise.all([
    supabase.from("assessments").select("*").eq("id", id).maybeSingle<Assessment>(),
    supabase.from("courses").select("*").order("created_at").returns<Course[]>(),
    supabase.from("focus_sessions").select("minutes").eq("assessment_id", id),
  ]);
  if (!a) notFound();
  const spent = (sessions ?? []).reduce((s, x) => s + (x.minutes ?? 0), 0);

  return (
    <>
      <Link href="/deadlines" className="text-sm text-slate-500 hover:text-slate-800">← Deadlines</Link>
      <div className="mt-2">
        <PageHeader
          title={a.title}
          subtitle={`Time logged: ${Math.round(spent / 6) / 10} h${a.est_hours ? ` of your ${a.est_hours} h estimate` : ""}`}
          action={
            <form action={setStatus}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="status" value={a.status === "done" ? "todo" : "done"} />
              <button className={btnGhostCls}>{a.status === "done" ? "Mark as not done" : "Mark as done"}</button>
            </form>
          }
        />
      </div>
      <Card>
        <form action={updateAssessment}>
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="back" value="/deadlines" />
          <AssessmentFields
            courses={courses ?? []}
            defaults={{
              title: a.title,
              course_id: a.course_id ?? "",
              type: a.type,
              due_at: isoToLocalInput(a.due_at, tz),
              weight_pct: a.weight_pct?.toString() ?? "",
              est_hours: a.est_hours?.toString() ?? "",
              start_slot: isoToLocalInput(a.start_slot, tz),
              first_step: a.first_step ?? "",
              score_pct: a.score_pct?.toString() ?? "",
            }}
          />
        </form>
        <form action={deleteAssessment} className="mt-6 border-t border-slate-100 pt-4">
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="back" value="/deadlines" />
          <ConfirmButton message="Delete this item?" className="text-sm text-rose-600 hover:text-rose-800">Delete</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
