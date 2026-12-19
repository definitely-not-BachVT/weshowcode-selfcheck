"use client";

import { useState } from "react";
import { Badge, Button, Overline, STATUS } from "@/components/ui";
import { STATUS_VI } from "@/components/ui/status";
import { useT } from "@/lib/i18n";
import type { SelfCheck } from "@/lib/contests";
import type { Review } from "@/lib/review";
import { field, hint } from "./controls";

// Runs the settings being edited (saved or not) on a sample answer. Nothing is stored.
export default function TestPanel({ selfCheck, token, problem, competitionId, roundId }: { selfCheck: SelfCheck; token: string; problem: string | null; competitionId: string; roundId: string }) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<{ review: Review; ranWith: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = JSON.stringify(selfCheck);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/organizer/test-review", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-organizer-token": token },
        body: JSON.stringify({ draft, selfCheck, competitionId, roundId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("Test failed. Try again.", "Chạy thử không thành công. Hãy thử lại."));
      setResult({ review: data, ranWith: current });
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Test failed. Try again.", "Chạy thử không thành công. Hãy thử lại."));
    } finally {
      setBusy(false);
    }
  }

  const r = result?.review;
  const max = r ? Math.round(r.criteria.reduce((n, c) => n + c.weight, 0) * 10) / 10 : 0;
  return (
    <section aria-label={t("Test rubric", "Thử rubric")} className="flex flex-col gap-3 border-t border-border pt-4">
      <Overline>{t("Test rubric", "Thử rubric")}</Overline>
      <label htmlFor="test-sample" className="sr-only">{t("Sample answer", "Câu trả lời mẫu")}</label>
      <textarea
        id="test-sample" rows={4} value={draft} onChange={(e) => setDraft(e.target.value)}
        placeholder={t("Paste a sample answer to judge with the settings on this page.", "Dán một câu trả lời mẫu để chấm bằng các cài đặt trên trang này.")} className={field}
      />
      {problem && <p className={hint}>{t("Fix the settings above to run a test.", "Hãy sửa các cài đặt ở trên để chạy thử.")}</p>}
      {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
      <div><Button variant="secondary" onClick={run} disabled={busy || !draft.trim() || !!problem}>{busy ? t("Testing…", "Đang thử…") : t("Run test", "Chạy thử")}</Button></div>
      {r && (
        <div role="status" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto font-display text-[22px] font-bold leading-[30px]">{r.total} / {max}</p>
            <Badge>{r.source === "simulated" ? t("Simulated", "Mô phỏng") : t("AI review", "AI chấm")}</Badge>
          </div>
          {result?.ranWith !== current && <Badge tone="warning">{t("Settings changed since this test", "Cài đặt đã đổi kể từ lần thử này")}</Badge>}
          <ul className="flex flex-col gap-1">
            {r.criteria.map((c) => (
              <li key={c.id} className="flex items-center gap-2 text-[13px] font-medium">
                <span className="mr-auto min-w-0 truncate">{c.name}</span>
                <span>{c.score}/{c.weight}</span>
                <Badge tone={STATUS[c.status].tone}>{t(STATUS[c.status].label, STATUS_VI[c.status])}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
