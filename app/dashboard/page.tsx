import { Badge, CriterionRow, Overline, type Status } from "@/components/ui";

// Sample data only: no real hustlyspace user data.
const ROWS: { name: string; weight: number; avg: number; status: Status }[] = [
  { name: "Practicality", weight: 25, avg: 19, status: "strong" },
  { name: "Insight", weight: 20, avg: 11, status: "gap" },
  { name: "Vision", weight: 20, avg: 8, status: "weak" },
  { name: "Creativity", weight: 15, avg: 11, status: "gap" },
  { name: "Product understanding", weight: 10, avg: 8, status: "strong" },
  { name: "Prototype & AI", weight: 10, avg: 7, status: "gap" },
];
const STATS = [["Teams self-checked", "42"], ["Average score", "64"], ["Reviews per team", "3.4"]];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3"><Overline>Organizer dashboard</Overline><Badge>Sample data</Badge></div>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">Where teams are strong and where they struggle</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {STATS.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-e1">
            <p className="font-display text-[28px] font-bold leading-8 tracking-tight">{v}</p>
            <p className="text-[13px] font-medium text-slate-400">{k}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-e1">
        <h2 className="font-display text-[22px] font-bold leading-[30px]">Average score by criterion</h2>
        <div className="mt-2 overflow-x-auto">
          <div className="min-w-[560px]">
            {ROWS.map((r) => <CriterionRow key={r.name} name={r.name} weight={r.weight} score={r.avg} status={r.status} />)}
          </div>
        </div>
        <p className="mt-4 text-[13px] font-medium text-slate-600">Most common gap: no answer to who pays and why (Vision).</p>
      </section>
    </div>
  );
}
