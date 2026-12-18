import { Badge } from "./Badge";
import { STATUS, type Status } from "./status";

export function CriterionRow(p: { name: string; weight: number; score: number; status: Status }) {
  const s = STATUS[p.status];
  return (
    <div className="flex items-center gap-4 border-b border-slate-200 py-4">
      <div className="w-40 shrink-0">
        <p className="text-base font-medium leading-6">{p.name}</p>
        <p className="text-[13px] font-medium leading-[18px] text-slate-400">Weight {p.weight}%</p>
      </div>
      <div
        className="h-2 w-[140px] shrink-0 overflow-hidden rounded-full bg-slate-200"
        role="meter"
        aria-label={`${p.name} score`}
        aria-valuemin={0}
        aria-valuemax={p.weight}
        aria-valuenow={p.score}
      >
        <div className={`h-2 ${s.bar}`} style={{ width: `${(p.score / p.weight) * 100}%` }} />
      </div>
      <p className="w-[52px] shrink-0 text-right text-base font-medium">
        {p.score}/{p.weight}
      </p>
      <Badge tone={s.tone}>{s.label}</Badge>
    </div>
  );
}
