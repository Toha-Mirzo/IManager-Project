import type { Metadata } from "next";
import { requireStudent } from "@/lib/data";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Study Drops" };

type Drop = { id: number; week: number; title: string; body: string; action: string | null; published_at: string };

export default async function DropsPage() {
  const { supabase } = await requireStudent();
  const { data } = await supabase.from("study_drops").select("*").order("week", { ascending: false }).returns<Drop[]>();
  const drops = data ?? [];
  return (
    <>
      <PageHeader title="Study Drops" subtitle="One short lesson a week on learning smarter, with one thing to try." />
      {drops.length === 0 ? (
        <EmptyState title="The first drop is on its way" text="A new lesson arrives every week." />
      ) : (
        <div className="space-y-4">
          {drops.map((d) => (
            <Card key={d.id}>
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Week {d.week}</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">{d.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
                {d.body.split(/\n\s*\n/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              {d.action && (
                <div className="mt-4 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900">
                  <strong>Try this week:</strong> {d.action}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
