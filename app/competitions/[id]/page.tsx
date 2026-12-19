import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import SelfCheckPanel from "@/components/review/SelfCheckPanel";
import RoundWorkspace from "@/components/workspace/RoundWorkspace";
import { Badge } from "@/components/ui";
import { toPublic } from "@/lib/contests";
import { T } from "@/lib/i18n";
import { getCompetition } from "@/lib/store";

export default async function CompetitionPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // the in-memory store changes between requests
  const found = await getCompetition((await params).id);
  if (!found) notFound();
  const comp = toPublic(found);

  return (
    <div className="flex flex-col gap-8">
      <Link href="/competitions" className="inline-flex min-h-11 items-center self-start text-[15px] font-medium text-link hover:underline"><T en="← All competitions" vi="← Tất cả cuộc thi" /></Link>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-e1">
        <div className="mr-auto">
          <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">{comp.name}</h1>
          <p className="text-[13px] font-medium leading-[18px] text-muted"><T en="Hosted by" vi="Tổ chức bởi" /> {comp.host}</p>
        </div>
        {comp.tags.map((t) => <Badge key={t}>{t}</Badge>)}
      </div>

      <ol className="flex flex-col gap-6">
        {comp.rounds.map((r) => (
          <li key={r.id} className="flex flex-col gap-4 rounded-3xl border border-border bg-inset p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="mr-auto font-display text-[22px] font-bold leading-[30px]">{r.name}</h2>
              {r.selfCheck && <Badge tone="success"><T en="Self-Check on" vi="Có Self-Check" /></Badge>}
            </div>
            <p className="text-base leading-6 text-text">{r.description}</p>
            <p className="text-[13px] font-medium leading-[18px] text-muted"><T en="Start" vi="Bắt đầu" /> {r.start} · <T en="End" vi="Kết thúc" /> {r.end}</p>
            <RoundWorkspace round={{ competitionId: comp.id, competitionName: comp.name, roundId: r.id, roundName: r.name }} />
            {r.selfCheck && <SelfCheckPanel competitionId={comp.id} roundId={r.id} mode={r.selfCheck.mode} criteria={r.selfCheck.criteria} />}
          </li>
        ))}
      </ol>
    </div>
  );
}
