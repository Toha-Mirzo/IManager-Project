"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { logFocus } from "@/lib/actions";

type Option = { id: string; label: string };

export function FocusTimer({ options }: { options: Option[] }) {
  const [target, setTarget] = useState(25);
  const [assessmentId, setAssessmentId] = useState<string>("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (startedAt === null) return;
    tick.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, [startedAt]);

  const remaining = Math.max(0, target * 60 - elapsed);
  const overtime = elapsed > target * 60;
  const mm = String(Math.floor((overtime ? elapsed - target * 60 : remaining) / 60)).padStart(2, "0");
  const ss = String((overtime ? elapsed - target * 60 : remaining) % 60).padStart(2, "0");
  const pct = Math.min(100, (elapsed / (target * 60)) * 100);

  function start() {
    setMsg(null);
    setElapsed(0);
    setStartedAt(Date.now());
  }

  function stop() {
    if (startedAt === null) return;
    const minutes = (Date.now() - startedAt) / 60000;
    const started = new Date(startedAt).toISOString();
    setStartedAt(null);
    if (minutes < 1) {
      setMsg("Under a minute, so it wasn't logged. Starting is the hardest part. Try again.");
      return;
    }
    startTransition(async () => {
      const res = await logFocus({ assessmentId: assessmentId || null, startedAt: started, minutes });
      setMsg(res.ok ? `Logged ${Math.round(minutes)} minutes. Nice work.` : `Couldn't save: ${res.error ?? "unknown error"}`);
      setElapsed(0);
    });
  }

  const running = startedAt !== null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Working on
          <select
            value={assessmentId}
            onChange={(e) => setAssessmentId(e.target.value)}
            disabled={running}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">General study</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Length
          <select
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            disabled={running}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            {[10, 25, 45, 60, 90].map((m) => (
              <option key={m} value={m}>{m} minutes{m === 10 ? " (just start)" : ""}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="my-8 text-center">
        <p className={`font-mono text-6xl font-bold tabular-nums ${overtime ? "text-emerald-600" : "text-slate-900"}`}>
          {overtime ? "+" : ""}{mm}:{ss}
        </p>
        <p className="mt-2 text-sm text-slate-500">{running ? (overtime ? "Time's up. Keep going or stop to log it." : "Phone away. One thing only.") : "Ready when you are."}</p>
        <div className="mx-auto mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex justify-center">
        {running ? (
          <button onClick={stop} disabled={pending} className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700">
            Stop and log
          </button>
        ) : (
          <button onClick={start} disabled={pending} className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {pending ? "Saving…" : "Start focus"}
          </button>
        )}
      </div>
      {msg && <p className="mt-4 text-center text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
