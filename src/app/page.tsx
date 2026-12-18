import Link from "next/link";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { btnCls, btnGhostCls } from "@/components/ui";

const features = [
  { title: "Catch-up plan", text: "Dump everything you've missed. Get a realistic week-by-week plan that fits the hours you actually have." },
  { title: "Every deadline, one place", text: "Assignments, quizzes, exams and group work from every course, with a tiny first step for each." },
  { title: "Grades and CGPA", text: "See your standing per course, what you need in the final, and an early warning before your CGPA slips." },
  { title: "Focus and weekly review", text: "A focus timer that teaches you how long things really take, and a 5-minute weekly reset." },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">S</span>
          {APP_NAME}
        </span>
        <nav className="flex items-center gap-2">
          <Link href="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-white">Log in</Link>
          <Link href="/signup" className={btnCls}>Get started</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-12 pt-10 sm:pt-16">
        <p className="mb-3 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">For students who feel behind</p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{APP_TAGLINE}</h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600">
          Missed lectures, piled-up assignments, a syllabus you haven&apos;t opened. {APP_NAME} turns the mess into a plan you can start today, with no guilt and no red overdue counters.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup" className={btnCls}>Create a free account</Link>
          <Link href="/login" className={btnGhostCls}>I already have one</Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-5 pb-20 sm:grid-cols-2">
        {features.map((f) => (
          <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{f.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
