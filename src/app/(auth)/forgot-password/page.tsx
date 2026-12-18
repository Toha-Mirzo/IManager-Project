import Link from "next/link";
import type { Metadata } from "next";
import { sendReset } from "../actions";
import { inputCls, labelCls, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-xl font-bold text-slate-900">Reset your password</h1>
      <p className="mt-1 text-sm text-slate-500">We&apos;ll email you a link to choose a new one.</p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
        {sp.message && <Notice kind="success">{sp.message}</Notice>}
      </div>
      <form action={sendReset} className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className={inputCls} />
        </div>
        <SubmitButton className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60" pendingText="Sending…">
          Send reset link
        </SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm"><Link href="/login" className="text-slate-500 hover:text-slate-800">Back to log in</Link></p>
    </>
  );
}
