import Link from "next/link";
import { setStatus } from "@/lib/actions";
import type { Assessment, Course } from "@/lib/data";
import { TYPE_LABEL } from "@/lib/data";
import { daysUntil, formatDue } from "@/lib/logic";
import { Badge } from "./ui";

export function dueLabel(due: string | null, tz: string) {
  const d = daysUntil(due);
  if (d === null) return { text: "No date", tone: "slate" as const };
  if (d < 0) return { text: `Was due ${formatDue(due, tz)}`, tone: "slate" as const };
  if (d === 0) return { text: "Due today", tone: "amber" as const };
  if (d === 1) return { text: "Due tomorrow", tone: "amber" as const };
  if (d <= 7) return { text: `In ${d} days`, tone: "sky" as const };
  return { text: formatDue(due, tz), tone: "slate" as const };
}

export function AssessmentRow({ a, course, tz, showFirstStep = true }: { a: Assessment; course?: Course; tz: string; showFirstStep?: boolean }) {
  const due = dueLabel(a.due_at, tz);
  const done = a.status === "done";
  return (
    <li className="flex items-start gap-3 py-3">
      <form action={setStatus}>
        <input type="hidden" name="id" value={a.id} />
        <input type="hidden" name="status" value={done ? "todo" : "done"} />
        <button
          aria-label={done ? "Mark as not done" : "Mark as done"}
          className={`mt-0.5 grid h-5 w-5 place-items-center rounded-md border text-[11px] font-bold ${done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white text-transparent hover:border-indigo-500"}`}
        >
          ✓
        </button>
      </form>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/deadlines/${a.id}`} className={`font-medium hover:text-indigo-700 ${done ? "text-slate-400 line-through" : "text-slate-900"}`}>
            {a.title}
          </Link>
          {course && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ background: course.color ?? "#6366f1" }} />
              {course.code || course.name}
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Badge tone={due.tone}>{due.text}</Badge>
          <Badge>{TYPE_LABEL[a.type] ?? a.type}</Badge>
          {a.weight_pct !== null && <Badge tone="indigo">{a.weight_pct}%</Badge>}
          {a.est_hours !== null && <Badge>{a.est_hours} h</Badge>}
        </div>
        {showFirstStep && a.first_step && !done && (
          <p className="mt-1.5 text-sm text-slate-600">
            <span className="font-semibold text-slate-700">First step:</span> {a.first_step}
          </p>
        )}
      </div>
    </li>
  );
}
