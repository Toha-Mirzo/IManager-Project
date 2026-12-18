// Pure helpers: grades, CGPA, triage, catch-up planning, dates.
// No framework imports, so they can be unit-tested directly.

export type GradeRow = { letter: string; min_pct: number; max_pct: number; points: number };

export const IIUM_SCALE: GradeRow[] = [
  { letter: "A", min_pct: 80, max_pct: 100, points: 4.0 },
  { letter: "A-", min_pct: 75, max_pct: 79.99, points: 3.67 },
  { letter: "B+", min_pct: 70, max_pct: 74.99, points: 3.33 },
  { letter: "B", min_pct: 65, max_pct: 69.99, points: 3.0 },
  { letter: "B-", min_pct: 60, max_pct: 64.99, points: 2.67 },
  { letter: "C+", min_pct: 55, max_pct: 59.99, points: 2.33 },
  { letter: "C", min_pct: 50, max_pct: 54.99, points: 2.0 },
  { letter: "D", min_pct: 45, max_pct: 49.99, points: 1.67 },
  { letter: "D-", min_pct: 40, max_pct: 44.99, points: 1.33 },
  { letter: "E", min_pct: 35, max_pct: 39.99, points: 1.0 },
  { letter: "F", min_pct: 0, max_pct: 34.99, points: 0.0 },
];

export function letterForPct(pct: number, scale: GradeRow[] = IIUM_SCALE): GradeRow {
  const sorted = [...scale].sort((a, b) => b.min_pct - a.min_pct);
  return sorted.find((g) => pct >= g.min_pct) ?? sorted[sorted.length - 1];
}

export function pointsForLetter(letter: string, scale: GradeRow[] = IIUM_SCALE): number | null {
  const row = scale.find((g) => g.letter === letter);
  return row ? row.points : null;
}

export function minPctForLetter(letter: string, scale: GradeRow[] = IIUM_SCALE): number | null {
  const row = scale.find((g) => g.letter === letter);
  return row ? row.min_pct : null;
}

export type ScoredItem = { weight_pct: number | null; score_pct: number | null };

/** Course standing from graded assessments. */
export function courseProgress(items: ScoredItem[]) {
  let earned = 0; // points out of 100 already secured
  let gradedWeight = 0;
  let totalWeight = 0;
  for (const it of items) {
    const w = Number(it.weight_pct ?? 0);
    totalWeight += w;
    if (it.score_pct !== null && it.score_pct !== undefined) {
      earned += (Number(it.score_pct) * w) / 100;
      gradedWeight += w;
    }
  }
  const currentPct = gradedWeight > 0 ? (earned / gradedWeight) * 100 : null;
  const remainingWeight = Math.max(0, 100 - gradedWeight);
  return { earned, gradedWeight, totalWeight, currentPct, remainingWeight };
}

/** Average % needed on everything not yet graded to reach targetPct overall. */
export function neededOnRemaining(earned: number, remainingWeight: number, targetPct: number): number | null {
  if (remainingWeight <= 0) return null;
  return ((targetPct - earned) / remainingWeight) * 100;
}

export type CgpaCourse = { credit_hours: number; points: number | null };

export function gpa(courses: CgpaCourse[]): number | null {
  let credits = 0;
  let qp = 0;
  for (const c of courses) {
    if (c.points === null) continue;
    credits += Number(c.credit_hours);
    qp += Number(c.credit_hours) * c.points;
  }
  return credits > 0 ? qp / credits : null;
}

export function combinedCgpa(
  priorCgpa: number | null,
  priorCredits: number | null,
  semester: CgpaCourse[],
): number | null {
  let credits = Number(priorCredits ?? 0);
  let qp = priorCgpa !== null && priorCredits ? priorCgpa * priorCredits : 0;
  if (priorCgpa === null) credits = 0;
  for (const c of semester) {
    if (c.points === null) continue;
    credits += Number(c.credit_hours);
    qp += Number(c.credit_hours) * c.points;
  }
  return credits > 0 ? qp / credits : null;
}

export function standing(cgpa: number | null) {
  if (cgpa === null) return { label: "Not enough data", tone: "neutral" as const };
  if (cgpa < 1.67) return { label: "Dismissal risk (below 1.67)", tone: "danger" as const };
  if (cgpa < 2.0) return { label: "Probation range (1.67–1.99)", tone: "warn" as const };
  if (cgpa < 2.2) return { label: "Good standing, close to 2.00", tone: "warn" as const };
  if (cgpa >= 3.5) return { label: "Dean's List range (3.50+)", tone: "great" as const };
  return { label: "Good standing", tone: "good" as const };
}

// ---------- Catch-up mode ----------

export type Triage = "must" | "should" | "minimum" | "skip";

export type PlanItem = {
  id: string;
  type: string;
  weight_pct: number | null;
  due_at: string | null;
  est_hours: number | null;
  triage: Triage | null;
};

export const DEFAULT_HOURS: Record<string, number> = {
  assignment: 3,
  quiz: 2,
  midterm: 6,
  final: 10,
  group: 3,
  reading: 1.5,
  lecture: 1.5,
  other: 2,
};

export function hoursFor(item: Pick<PlanItem, "type" | "est_hours" | "triage">): number {
  const base = item.est_hours ?? DEFAULT_HOURS[item.type] ?? 2;
  if (item.triage === "skip") return 0;
  if (item.triage === "minimum") return Math.round(base * 0.4 * 2) / 2 || 0.5;
  return base;
}

/** Suggest a triage level from weight, type and timing. */
export function suggestTriage(item: Pick<PlanItem, "type" | "weight_pct" | "due_at">, now: Date): Triage {
  const w = Number(item.weight_pct ?? 0);
  const due = item.due_at ? new Date(item.due_at) : null;
  const overdue = due !== null && due.getTime() < now.getTime();
  const daysLeft = due ? (due.getTime() - now.getTime()) / 86_400_000 : null;

  if (item.type === "midterm" || item.type === "final") return "must";
  if (w >= 10) return "must";
  if (!overdue && daysLeft !== null && daysLeft <= 7 && w >= 3) return "must";
  if (item.type === "lecture" || item.type === "reading") return overdue ? "minimum" : "should";
  if (overdue && w < 3) return w === 0 ? "skip" : "minimum";
  return "should";
}

const RANK: Record<Triage, number> = { must: 0, should: 1, minimum: 2, skip: 3 };

export function mondayOf(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = x.getUTCDay(); // 0 Sun
  const diff = (day + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x;
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export type PlanResult = {
  assignments: { id: string; week: string; hours: number }[];
  weeks: { week: string; hours: number }[];
  totalHours: number;
  capacity: number;
  overflowHours: number;
};

/**
 * Greedy recovery schedule: sort by triage then due date, then fill each week
 * up to the student's weekly hours. Items due earlier are never pushed past
 * their due week if there is room before it.
 */
export function buildPlan(items: PlanItem[], weeklyHours: number, now: Date, weeksAvailable: number): PlanResult {
  const cap = Math.max(1, weeklyHours);
  const weeksN = Math.max(1, weeksAvailable);
  const start = mondayOf(now);
  const weekKeys = Array.from({ length: weeksN }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i * 7);
    return isoDate(d);
  });
  const load = new Map<string, number>(weekKeys.map((k) => [k, 0]));

  const sorted = [...items]
    .filter((it) => it.triage !== "skip")
    .sort((a, b) => {
      const ra = RANK[a.triage ?? "should"];
      const rb = RANK[b.triage ?? "should"];
      if (ra !== rb) return ra - rb;
      const da = a.due_at ? new Date(a.due_at).getTime() : Infinity;
      const db = b.due_at ? new Date(b.due_at).getTime() : Infinity;
      return da - db;
    });

  const assignments: PlanResult["assignments"] = [];
  let total = 0;
  for (const it of sorted) {
    const h = hoursFor(it);
    total += h;
    let chosen = weekKeys.find((k) => (load.get(k) ?? 0) + h <= cap);
    if (!chosen) {
      // Nothing fits: put it in the least-loaded week (overflow is reported).
      chosen = weekKeys.reduce((best, k) => ((load.get(k) ?? 0) < (load.get(best) ?? 0) ? k : best), weekKeys[0]);
    }
    load.set(chosen, (load.get(chosen) ?? 0) + h);
    assignments.push({ id: it.id, week: chosen, hours: h });
  }

  const capacity = cap * weeksN;
  return {
    assignments,
    weeks: weekKeys.map((k) => ({ week: k, hours: Math.round((load.get(k) ?? 0) * 10) / 10 })),
    totalHours: Math.round(total * 10) / 10,
    capacity,
    overflowHours: Math.max(0, Math.round((total - capacity) * 10) / 10),
  };
}

export function weeksBetween(from: Date, to: Date): number {
  return Math.max(1, Math.ceil((to.getTime() - from.getTime()) / (7 * 86_400_000)));
}

// ---------- Dates in the student's time zone ----------

export function todayInTz(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function formatDue(iso: string | null, tz: string): string {
  if (!iso) return "No date";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function daysUntil(iso: string | null, now: Date = new Date()): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}

/** Convert a datetime-local value (no zone) entered in tz into an ISO string. */
export function localInputToIso(value: string, tz: string): string | null {
  if (!value) return null;
  // value like 2026-12-20T23:59
  const [datePart, timePart = "23:59"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  const asUtc = Date.UTC(y, m - 1, d, hh, mm);
  // Find the offset of tz at that moment.
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(asUtc)).map((p) => [p.type, p.value]));
  const tzAsUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  const offset = tzAsUtc - asUtc;
  return new Date(asUtc - offset).toISOString();
}

export function isoToLocalInput(iso: string | null, tz: string): string {
  if (!iso) return "";
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const p = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
