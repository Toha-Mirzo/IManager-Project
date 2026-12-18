import type { Metadata } from "next";
import { requireStudent } from "@/lib/data";
import { saveSettings } from "@/lib/actions";
import { Card, Notice, PageHeader, inputCls, labelCls } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Settings" };

const ZONES = ["Asia/Kuala_Lumpur", "Asia/Tashkent", "Asia/Jakarta", "Asia/Singapore", "Asia/Dubai", "Europe/London", "UTC"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { profile, user } = await requireStudent();
  return (
    <>
      <PageHeader title="Settings" subtitle={user.email ?? ""} />
      {sp.saved && <div className="mb-4"><Notice kind="success">Saved.</Notice></div>}
      {sp.error && <div className="mb-4"><Notice kind="error">{sp.error}</Notice></div>}
      <Card className="max-w-lg">
        <form action={saveSettings} className="space-y-4">
          <div>
            <label className={labelCls} htmlFor="full_name">Name</label>
            <input id="full_name" name="full_name" defaultValue={profile.full_name ?? ""} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="weekly_study_hours">Study hours per week</label>
            <input id="weekly_study_hours" name="weekly_study_hours" type="number" min={1} max={80} step={0.5} defaultValue={profile.weekly_study_hours ?? 10} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="timezone">Time zone</label>
            <select id="timezone" name="timezone" defaultValue={profile.timezone} className={inputCls}>
              {ZONES.map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}
            </select>
          </div>
          <SubmitButton>Save</SubmitButton>
        </form>
        <form action="/auth/signout" method="post" className="mt-6 border-t border-slate-100 pt-4">
          <button className="text-sm text-slate-500 hover:text-slate-800">Log out</button>
        </form>
      </Card>
    </>
  );
}
