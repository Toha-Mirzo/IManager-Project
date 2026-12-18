import Link from "next/link";
import type { Metadata } from "next";
import { signUp } from "../actions";
import { inputCls, labelCls, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Free. Takes under a minute.</p>
      {sp.error && <div className="mt-4"><Notice kind="error">{sp.error}</Notice></div>}
      <form action={signUp} className="mt-4 space-y-4">
        <div>
          <label className={labelCls} htmlFor="full_name">Your name</label>
          <input id="full_name" name="full_name" required autoComplete="name" className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
        </div>
        <SubmitButton className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60" pendingText="Creating account…">
          Create account
        </SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account? <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">Log in</Link>
      </p>
    </>
  );
}
