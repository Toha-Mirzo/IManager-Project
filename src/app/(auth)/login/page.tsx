import Link from "next/link";
import type { Metadata } from "next";
import { logIn } from "../actions";
import { inputCls, labelCls, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-xl font-bold text-slate-900">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Log in to see what needs you today.</p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice kind="error">{sp.error}</Notice>}
        {sp.message && <Notice kind="success">{sp.message}</Notice>}
      </div>
      <form action={logIn} className="mt-4 space-y-4">
        <input type="hidden" name="next" value={sp.next ?? "/today"} />
        <div>
          <label className={labelCls} htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className={inputCls} />
        </div>
        <SubmitButton className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60" pendingText="Logging in…">
          Log in
        </SubmitButton>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link href="/forgot-password" className="text-slate-500 hover:text-slate-800">Forgot password?</Link>
        <Link href="/signup" className="font-semibold text-indigo-600 hover:text-indigo-800">Create account</Link>
      </div>
    </>
  );
}
