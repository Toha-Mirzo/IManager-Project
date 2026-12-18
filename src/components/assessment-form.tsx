import type { Course } from "@/lib/data";
import { TYPE_LABEL } from "@/lib/data";
import { inputCls, labelCls } from "./ui";
import { SubmitButton } from "./submit-button";

export function AssessmentFields({
  courses,
  defaults = {},
}: {
  courses: Course[];
  defaults?: Partial<Record<"title" | "course_id" | "type" | "due_at" | "weight_pct" | "est_hours" | "start_slot" | "first_step" | "score_pct", string>>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className={labelCls} htmlFor="title">What is it?</label>
        <input id="title" name="title" required placeholder="e.g. Marketing plan report" defaultValue={defaults.title} className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="course_id">Course</label>
        <select id="course_id" name="course_id" defaultValue={defaults.course_id ?? ""} className={inputCls}>
          <option value="">No course</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.code ? `${c.code} · ${c.name}` : c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="type">Type</label>
        <select id="type" name="type" defaultValue={defaults.type ?? "assignment"} className={inputCls}>
          {Object.entries(TYPE_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="due_at">Due</label>
        <input id="due_at" name="due_at" type="datetime-local" defaultValue={defaults.due_at} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls} htmlFor="weight_pct">Worth (%)</label>
          <input id="weight_pct" name="weight_pct" type="number" min={0} max={100} step={0.5} defaultValue={defaults.weight_pct} className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="est_hours">Your estimate (h)</label>
          <input id="est_hours" name="est_hours" type="number" min={0} max={200} step={0.5} defaultValue={defaults.est_hours} className={inputCls} />
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="start_slot">When will you start?</label>
        <input id="start_slot" name="start_slot" type="datetime-local" defaultValue={defaults.start_slot} className={inputCls} />
        <p className="mt-1 text-xs text-slate-500">Picking a start time makes you far more likely to finish on time.</p>
      </div>
      <div>
        <label className={labelCls} htmlFor="first_step">First 10-minute step</label>
        <input id="first_step" name="first_step" placeholder="e.g. Open the brief and list the 4 sections" defaultValue={defaults.first_step} className={inputCls} />
      </div>
      {defaults.score_pct !== undefined && (
        <div>
          <label className={labelCls} htmlFor="score_pct">Your mark (%)</label>
          <input id="score_pct" name="score_pct" type="number" min={0} max={100} step={0.1} defaultValue={defaults.score_pct} className={inputCls} />
        </div>
      )}
      <div className="sm:col-span-2">
        <SubmitButton>Save</SubmitButton>
      </div>
    </div>
  );
}
