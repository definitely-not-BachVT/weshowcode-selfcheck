"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import type { Review } from "@/lib/review";
import { Badge, Button, Overline, STATUS } from "@/components/ui";
import { STATUS_VI } from "@/components/ui/status";

export type Run = { score: number; when: string };

export default function ReviewDashboard({
  review, runs, busy, onReReview,
}: { review: Review; runs: Run[]; busy: boolean; onReReview: () => void }) {
  const t = useT();
  const [sel, setSel] = useState(review.criteria[0].id);
  const c = review.criteria.find((x) => x.id === sel) ?? review.criteria[0];
  const s = STATUS[c.status];
  const n = runs.length;
  const delta = n > 1 ? runs[n - 1].score - runs[n - 2].score : 0;
  const ref = useRef<HTMLElement>(null);
  const pct = review.mode === "weighted_percentage";
  const unit = (n: number) => (pct ? `${n}%` : `${n} ${t("pts", "điểm")}`);
  const weightWord = pct ? t("Weight", "Trọng số") : t("Max", "Tối đa");
  const max = Math.round(review.criteria.reduce((t, c) => t + c.weight, 0) * 10) / 10;

  // A new result lands below the form: bring it into view and move focus there for keyboard and screen reader users.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true }); // plain focus() would scroll to the end of a result taller than the screen
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [n]);

  return (
    <section ref={ref} tabIndex={-1} aria-label={t("Review result", "Kết quả chấm")} className="flex flex-col gap-6 rounded-3xl border border-border bg-surface p-6 shadow-e2 scroll-mt-4 focus:outline-none focus-visible:outline-2">
      <p role="status" className="sr-only">{t(`Review v${n} complete. Score ${review.total} out of ${max}.`, `Đã chấm xong bản v${n}. Điểm ${review.total} trên ${max}.`)}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-semibold">{t("Founder memo", "Founder memo")} · {t("draft", "bản nháp")} v{n}</h2>
          <Badge>{review.source === "simulated" ? t("Simulated review", "Chấm mô phỏng") : t("AI review", "AI chấm")}</Badge>
        </div>
        <div className="flex items-center gap-3">
          {delta > 0 && <Badge tone="success">+{delta} {t("since", "so với")} v{n - 1}</Badge>}
          <Button variant="secondary" onClick={onReReview} disabled={busy}>
            {busy ? t("Reviewing…", "Đang chấm…") : t("Re-review", "Chấm lại")}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex w-full flex-col gap-2 lg:w-80 lg:shrink-0">
          <Overline>{t("Rubric", "Rubric")} · {review.criteria.length} {t("criteria", "tiêu chí")}</Overline>
          {review.criteria.map((x) => (
            <button
              key={x.id}
              onClick={() => setSel(x.id)}
              aria-pressed={x.id === c.id}
              className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                x.id === c.id ? "border-ok bg-ok-bg" : "border-border bg-surface hover:bg-inset"
              }`}
            >
              <Image src={STATUS[x.status].dot} alt="" width={8} height={8} unoptimized />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-6">{x.name}</span>
                <span className="block text-[13px] font-medium leading-[18px] text-muted">{weightWord} {unit(x.weight)}</span>
              </span>
              <span className="text-base font-medium">{x.score}/{x.weight}</span>
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-2xl bg-inset p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-[22px] font-bold leading-[30px]">{c.name}</h3>
              <p className="text-[13px] font-medium leading-[18px] text-muted">{weightWord} {unit(c.weight)} · {t("Score", "Điểm")} {c.score}/{c.weight}</p>
            </div>
            <Badge tone={s.tone}>{t(s.label, STATUS_VI[c.status])}</Badge>
          </div>
          <div className="flex flex-col gap-1">
            <Overline>{t("The rubric asks", "Rubric yêu cầu")}</Overline>
            <p className="text-base leading-6">{c.asks}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Overline>{t("What the review found", "Kết quả chấm cho thấy")}</Overline>
            {c.findings.map((f, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg bg-surface p-3">
                <Badge tone={f.kind === "found" ? "success" : "warning"}>{f.kind === "found" ? t("Found", "Có") : t("Missing", "Thiếu")}</Badge>
                <p className="flex-1 text-base leading-6">{f.text}</p>
              </div>
            ))}
          </div>
          {c.fix && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-inset p-4">
              <Badge tone="success">{t("Do this next", "Nên làm tiếp")}</Badge>
              <p className="flex-1 basis-40 text-base leading-6">{c.fix.text}</p>
              <p className="whitespace-nowrap text-base font-medium text-ok-text">+{c.fix.pts} {t("pts", "điểm")}</p>
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-3 lg:w-[280px] lg:shrink-0">
          <Overline>{t("Iterations", "Các lần chấm")}</Overline>
          {runs.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
              <div className="flex-1">
                <p className="text-base font-medium leading-6">v{i + 1}</p>
                <p className="text-[13px] font-medium leading-[18px] text-muted">{r.when === "Today" ? t("Today", "Hôm nay") : t("Just now", "Vừa xong")}</p>
              </div>
              <p className="font-display text-[28px] font-bold leading-8 tracking-tight">{r.score}</p>
              {i === 0 ? <Badge>{t("First review", "Lần chấm đầu")}</Badge> : <Badge tone={r.score >= runs[i - 1].score ? "success" : "danger"}>{r.score >= runs[i - 1].score ? "+" : ""}{r.score - runs[i - 1].score}</Badge>}
            </div>
          ))}
          <div className="flex flex-col gap-2 rounded-2xl bg-inset p-4">
            <span><Badge>{t("Advisory only", "Chỉ mang tính tham khảo")}</Badge></span>
            <p className="text-[13px] font-medium leading-[18px] text-text">
              {t("AI feedback helps you improve before the deadline. Official judges decide the final score.", "Nhận xét của AI giúp bạn cải thiện trước hạn chót. Điểm cuối cùng do ban giám khảo quyết định.")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
