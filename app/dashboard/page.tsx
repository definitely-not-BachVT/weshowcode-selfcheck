import { Badge, CriterionRow, Overline, type Status } from "@/components/ui";
import { T } from "@/lib/i18n";

// Sample data only: no real hustlyspace user data.
const ROWS: { name: string; weight: number; avg: number; status: Status }[] = [
  { name: "Practicality", weight: 25, avg: 19, status: "strong" },
  { name: "Insight", weight: 20, avg: 11, status: "gap" },
  { name: "Vision", weight: 20, avg: 8, status: "weak" },
  { name: "Creativity", weight: 15, avg: 11, status: "gap" },
  { name: "Product understanding", weight: 10, avg: 8, status: "strong" },
  { name: "Prototype & AI", weight: 10, avg: 7, status: "gap" },
];
const STATS = [["Teams self-checked", "Nhóm đã tự chấm", "42"], ["Average score", "Điểm trung bình", "64"], ["Reviews per team", "Lượt chấm mỗi nhóm", "3.4"]];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3"><Overline><T en="Organizer dashboard" vi="Thống kê cho ban tổ chức" /></Overline><Badge><T en="Sample data" vi="Dữ liệu mẫu" /></Badge></div>
        <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]"><T en="Where teams are strong and where they struggle" vi="Nhóm mạnh ở đâu và vướng ở đâu" /></h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {STATS.map(([k, kv, v]) => (
          <div key={k} className="rounded-2xl border border-border bg-surface p-6 shadow-e1">
            <p className="font-display text-[28px] font-bold leading-8 tracking-tight">{v}</p>
            <p className="text-[13px] font-medium text-muted"><T en={k} vi={kv} /></p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-e1">
        <h2 className="font-display text-[22px] font-bold leading-[30px]"><T en="Average score by criterion" vi="Điểm trung bình theo tiêu chí" /></h2>
        <div className="mt-2 overflow-x-auto">
          <div className="min-w-[560px]">
            {ROWS.map((r) => <CriterionRow key={r.name} name={r.name} weight={r.weight} score={r.avg} status={r.status} />)}
          </div>
        </div>
        <p className="mt-4 text-[13px] font-medium text-text"><T en="Most common gap: no answer to who pays and why (Vision)." vi="Thiếu sót phổ biến nhất: chưa trả lời ai trả tiền và vì sao (Tầm nhìn)." /></p>
      </section>
    </div>
  );
}
