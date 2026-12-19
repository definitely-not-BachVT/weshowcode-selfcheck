import Link from "next/link";
import { connection } from "next/server";
import { Badge, Overline } from "@/components/ui";
import { T } from "@/lib/i18n";
import { listCompetitions } from "@/lib/store";

export default async function CompetitionsPage() {
  await connection(); // the in-memory store changes between requests
  return (
    <div className="flex max-w-[760px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Overline><T en="Competitions" vi="Cuộc thi" /></Overline>
        <h1 className="font-display text-[44px] font-extrabold leading-[52px] tracking-[-0.03em]"><T en="Pick a competition" vi="Chọn một cuộc thi" /></h1>
        <p className="text-lg leading-7 text-text"><T en="Rounds that offer AI Self-Check let you score a draft before you submit." vi="Các vòng có AI Self-Check cho phép bạn chấm thử bản nháp trước khi nộp." /></p>
      </div>
      <ul className="flex flex-col gap-3">
        {(await listCompetitions()).map((c) => (
          <li key={c.id}>
            <Link href={`/competitions/${c.id}`} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-e1 hover:bg-inset">
              <div className="mr-auto">
                <p className="text-base font-medium leading-6">{c.name}</p>
                <p className="text-[13px] font-medium leading-[18px] text-muted">{c.host} · {c.rounds.length} <T en="rounds" vi="vòng" /></p>
              </div>
              {c.tags.map((t) => <Badge key={t}>{t}</Badge>)}
              {c.rounds.some((r) => r.selfCheck?.enabled) && <Badge tone="success"><T en="Self-Check on" vi="Có Self-Check" /></Badge>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
