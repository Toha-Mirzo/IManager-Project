import type { Metadata } from "next";
import { requireStudent } from "@/lib/data";
import { saveReview } from "@/lib/actions";
import { isoDate, mondayOf } from "@/lib/logic";
import { Card, Notice, PageHeader, inputCls, labelCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Weekly review" };

type Review = { week_start: string; wins: string | null; misses: string | null; top3: string[] | null; days_active: number | null };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireStudent();
  const weekStart = mondayOf(new Date());
  const key = isoDate(weekStart);
  const [{ data: current }, { data: history }, { data: focus }, { data: done }] = await Promise.all([
    supabase.from("weekly_reviews").select("*").eq("week_start", key).maybeSingle<Review>(),
    supabase.from("weekly_reviews").select("week_start,days_active").order("week_start", { ascending: false }).limit(8),
    supabase.from("focus_sessions").select("started_at").gte("started_at", weekStart.toISOString()),
    supabase.from("assessments").select("completed_at").eq("status", "done").gte("completed_at", weekStart.toISOString()),
  ]);
  const days = new Set<string>();
  const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: profile.timezone }).format(new Date(iso));
  (focus ?? []).forEach((f) => days.add(dayKey(f.started_at)));
  (done ?? []).forEach((d) => d.completed_at && days.add(dayKey(d.completed_at)));
  const suggested = current?.days_active ?? days.size;
  const top = current?.top3 ?? [];

  return (
    <>
      <PageHeader title="Weekly review" subtitle="5 minutes, once a week. Look back, then pick next week's top 3." />
      {sp.saved && <div className="mb-4"><Notice kind="success">Saved. See you next week.</Notice></div>}
      {sp.error && <div className="mb-4"><Notice kind="error">{sp.error}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form action={saveReview} className="space-y-4">
            <input type="hidden" name="week_start" value={key} />
            <div>
              <label className={labelCls} htmlFor="wins">What went well this week?</label>
              <textarea id="wins" name="wins" rows={2} defaultValue={current?.wins ?? ""} className={inputCls} />
            </div>
            <div>
              <label className={labelCls} htmlFor="misses">What didn&apos;t happen, and why? (no guilt, just facts)</label>
              <textarea id="misses" name="misses" rows={2} defaultValue={current?.misses ?? ""} className={inputCls} />
            </div>
            <div>
              <p className={labelCls}>Next week&apos;s top 3</p>
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <input key={i} name={`top${i + 1}`} defaultValue={top[i] ?? ""} placeholder={`Priority ${i + 1}`} className={inputCls} />
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="days_active">Days you studied this week</label>
              <input id="days_active" name="days_active" type="number" min={0} max={7} defaultValue={suggested} className={`${inputCls} max-w-24`} />
              <p className="mt-1 text-xs text-slate-500">We counted {days.size} from your focus sessions and finished tasks.</p>
            </div>
            <SubmitButton>Save review</SubmitButton>
          </form>
        </Card>
        <Card className="h-fit">
          <h2 className="font-semibold text-slate-900">Consistency</h2>
          <p className="mt-1 text-xs text-slate-500">Days studied per week. The goal is steady, not perfect: never miss twice in a row.</p>
          <ul className="mt-3 space-y-2">
            {(history ?? []).length === 0 && <li className="text-sm text-slate-400">Your weeks will show up here.</li>}
            {(history ?? []).map((h) => (
              <li key={h.week_start} className="flex items-center gap-2 text-sm">
                <span className="w-16 text-slate-500">{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(h.week_start))}</span>
                <span className="flex gap-0.5">
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className={`h-3 w-3 rounded-sm ${i < (h.days_active ?? 0) ? "bg-emerald-500" : "bg-slate-200"}`} />
                  ))}
                </span>
                <span className="font-semibold text-slate-700">{h.days_active ?? 0}/7</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
