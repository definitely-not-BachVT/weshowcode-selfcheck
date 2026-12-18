import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import SelfCheckPanel from "@/components/review/SelfCheckPanel";
import { Badge } from "@/components/ui";
import { toPublic } from "@/lib/contests";
import { getCompetition } from "@/lib/store";

export default async function CompetitionPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // the in-memory store changes between requests
  const found = getCompetition((await params).id);
  if (!found) notFound();
  const comp = toPublic(found);

  return (
    <div className="flex flex-col gap-8">
      <Link href="/competitions" className="text-[15px] font-medium text-blue-700 hover:underline">← All competitions</Link>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-e1">
        <div className="mr-auto">
          <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">{comp.name}</h1>
          <p className="text-[13px] font-medium leading-[18px] text-slate-400">Hosted by {comp.host}</p>
        </div>
        {comp.tags.map((t) => <Badge key={t}>{t}</Badge>)}
      </div>

      <ol className="flex flex-col gap-6">
        {comp.rounds.map((r) => (
          <li key={r.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-soft p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="mr-auto font-display text-[22px] font-bold leading-[30px]">{r.name}</h2>
              {r.selfCheck && <Badge tone="blue">Self-Check on</Badge>}
            </div>
            <p className="text-base leading-6 text-slate-600">{r.description}</p>
            <p className="text-[13px] font-medium leading-[18px] text-slate-400">Start {r.start} · End {r.end}</p>
            {r.selfCheck && <SelfCheckPanel competitionId={comp.id} roundId={r.id} mode={r.selfCheck.mode} criteria={r.selfCheck.criteria} />}
          </li>
        ))}
      </ol>
    </div>
  );
}
