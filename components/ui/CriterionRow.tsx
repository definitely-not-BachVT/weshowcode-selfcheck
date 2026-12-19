"use client";

import { useT } from "@/lib/i18n";
import { Badge } from "./Badge";
import { STATUS, STATUS_VI, type Status } from "./status";

export function CriterionRow(p: { name: string; weight: number; score: number; status: Status }) {
  const t = useT();
  const s = STATUS[p.status];
  return (
    <div className="flex items-center gap-4 border-b border-border py-4">
      <div className="w-40 shrink-0">
        <p className="text-base font-medium leading-6">{p.name}</p>
        <p className="text-[13px] font-medium leading-[18px] text-muted">{t("Weight", "Trọng số")} {p.weight}%</p>
      </div>
      <div
        className="h-2 w-[140px] shrink-0 overflow-hidden rounded-full bg-inset"
        role="meter"
        aria-label={t(`${p.name} score`, `Điểm ${p.name}`)}
        aria-valuemin={0}
        aria-valuemax={p.weight}
        aria-valuenow={p.score}
      >
        <div className={`h-2 ${s.bar}`} style={{ width: `${(p.score / p.weight) * 100}%` }} />
      </div>
      <p className="w-[52px] shrink-0 text-right text-base font-medium">
        {p.score}/{p.weight}
      </p>
      <Badge tone={s.tone}>{t(s.label, STATUS_VI[p.status])}</Badge>
    </div>
  );
}
