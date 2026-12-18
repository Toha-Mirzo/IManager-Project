import type { Metadata } from "next";
import { updatePassword } from "../(auth)/actions";
import { inputCls, labelCls, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "New password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Choose a new password</h1>
        {sp.error && <div className="mt-4"><Notice kind="error">{sp.error}</Notice></div>}
        <form action={updatePassword} className="mt-4 space-y-4">
          <div>
            <label className={labelCls} htmlFor="password">New password</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
          </div>
          <SubmitButton className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            Save password
          </SubmitButton>
        </form>
      </div>
    </main>
  );
}
