import Link from "next/link";
import type { Metadata } from "next";
import { requireStudent, type Course } from "@/lib/data";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Timetable" };

const DAYS = [
  { i: 1, label: "Mon" },
  { i: 2, label: "Tue" },
  { i: 3, label: "Wed" },
  { i: 4, label: "Thu" },
  { i: 5, label: "Fri" },
  { i: 6, label: "Sat" },
  { i: 0, label: "Sun" },
];

type Session = { id: string; course_id: string; weekday: number; start_time: string; end_time: string; location: string | null };

export default async function TimetablePage() {
  const { supabase } = await requireStudent();
  const [{ data: courses }, { data: sessions }] = await Promise.all([
    supabase.from("courses").select("*").returns<Course[]>(),
    supabase.from("class_sessions").select("*").order("start_time").returns<Session[]>(),
  ]);
  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));
  const list = sessions ?? [];
  const usedDays = DAYS.filter((d) => d.i !== 0 && d.i !== 6 ? true : list.some((s) => s.weekday === d.i));

  return (
    <>
      <PageHeader title="Timetable" subtitle="Your week of classes. Add class times inside each course." />
      {list.length === 0 ? (
        <EmptyState title="No class times yet" text="Open a course and add when it meets. Your weekly grid will appear here." href="/courses" cta="Go to courses" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {usedDays.map((d) => {
            const day = list.filter((s) => s.weekday === d.i);
            return (
              <div key={d.i} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <p className="mb-2 text-sm font-semibold text-slate-500">{d.label}</p>
                {day.length === 0 && <p className="text-xs text-slate-400">Free</p>}
                <div className="space-y-2">
                  {day.map((s) => {
                    const c = courseMap.get(s.course_id);
                    return (
                      <Link key={s.id} href={`/courses/${s.course_id}`} className="block rounded-xl p-2 text-sm text-white" style={{ background: c?.color ?? "#6366f1" }}>
                        <p className="font-semibold leading-tight">{c?.code || c?.name}</p>
                        <p className="text-xs opacity-90">
                          {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                          {s.location ? ` · ${s.location}` : ""}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
