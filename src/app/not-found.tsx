import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">This page doesn&apos;t exist</h1>
      <Link href="/today" className="mt-4 font-semibold text-indigo-600">Go to Today</Link>
    </main>
  );
}
