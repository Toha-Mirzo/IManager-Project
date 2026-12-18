import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/data";
import { saveOnboarding } from "@/lib/actions";
import { inputCls, labelCls, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = { title: "Set up" };

export default async function Onboarding({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { profile } = await requireStudent({ allowNotOnboarded: true });
  if (profile.onboarded) redirect("/today");
  const sp = await searchParams;
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <p className="text-sm font-semibold text-indigo-600">Step 1 of 2</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Let&apos;s set up your semester</h1>
      <p className="mt-1 text-sm text-slate-500">
        Two minutes. {APP_NAME} uses this to spread your work across the weeks you have left.
      </p>
      {sp.error && <div className="mt-4"><Notice kind="error">{sp.error}</Notice></div>}
      <form action={saveOnboarding} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className={labelCls} htmlFor="full_name">What should we call you?</label>
          <input id="full_name" name="full_name" defaultValue={profile.full_name ?? ""} className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="university">University</label>
          <select id="university" name="university" className={inputCls} defaultValue="IIUM">
            <option value="IIUM">IIUM (International Islamic University Malaysia)</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">More universities are coming. IIUM&apos;s grade scale is built in.</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="semester_name">Semester name</label>
          <input id="semester_name" name="semester_name" placeholder="Semester 2, 2026/2027" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="start_date">Semester starts</label>
            <input id="start_date" name="start_date" type="date" required className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="end_date">Last exam day</label>
            <input id="end_date" name="end_date" type="date" required className={inputCls} />
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="weekly_study_hours">Hours you can realistically study per week (outside class)</label>
          <input id="weekly_study_hours" name="weekly_study_hours" type="number" min={1} max={80} step={0.5} defaultValue={10} className={inputCls} />
          <p className="mt-1 text-xs text-slate-500">Be honest, not ambitious. You can change it anytime.</p>
        </div>
        <input type="hidden" name="timezone" value={profile.timezone || "Asia/Kuala_Lumpur"} />
        <SubmitButton className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          Next: add your courses
        </SubmitButton>
      </form>
    </main>
  );
}
