"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";

const links = [
  { href: "/today", label: "Today" },
  { href: "/catch-up", label: "Catch-up" },
  { href: "/deadlines", label: "Deadlines" },
  { href: "/courses", label: "Courses" },
  { href: "/timetable", label: "Timetable" },
  { href: "/grades", label: "Grades" },
  { href: "/focus", label: "Focus" },
  { href: "/review", label: "Weekly review" },
  { href: "/drops", label: "Study Drops" },
];

export function Nav({ name }: { name: string }) {
  const pathname = usePathname();
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
        <Link href="/today" className="mb-6 flex items-center gap-2 px-2 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">S</span>
          {APP_NAME}
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 pt-4">
          <Link href="/settings" className="block truncate px-3 text-sm font-medium text-slate-700 hover:text-slate-900">{name}</Link>
          <form action="/auth/signout" method="post">
            <button className="mt-1 px-3 text-sm text-slate-500 hover:text-slate-800">Log out</button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/today" className="flex items-center gap-2 font-bold">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-xs text-white">S</span>
            {APP_NAME}
          </Link>
          <Link href="/settings" className="text-sm font-medium text-slate-600">Settings</Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none]">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
