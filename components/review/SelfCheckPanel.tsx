"use client";

import { useState } from "react";
import ReviewDashboard, { type Run } from "@/components/review/ReviewDashboard";
import { Badge, Button, inputBase, Overline } from "@/components/ui";
import type { PublicCriterion, ScoringMode } from "@/lib/contests";
import { useT } from "@/lib/i18n";
import type { Review } from "@/lib/review";

const SAMPLE = `Our prototype adds an AI Self-Check to the hustlyspace submission flow. Instead of a chatbot, organizers publish a rubric and participants can score a draft as many times as they like.
We observed that the Categories filter shows 0 contests, and 3 organizers had mismatched round dates.
Build plan: month 1 the review gate, month 2 the organizer dashboard, month 3 team boards. We use synthetic data only.`;

export default function SelfCheckPanel({ competitionId, roundId, mode, criteria }: { competitionId: string; roundId: string; mode: ScoringMode; criteria: PublicCriterion[] }) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputId = `draft-${roundId}`;

  async function run() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionId, roundId, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("Review failed. Try again.", "Chấm bài không thành công. Hãy thử lại."));
      setReview(data);
      setRuns((r) => [...r, { score: data.total, when: r.length ? "Just now" : "Today" }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Review failed. Try again.", "Chấm bài không thành công. Hãy thử lại."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-e1">
        <div className="flex flex-wrap items-center gap-2">
          <Overline>AI Self-Check</Overline>
          {criteria.map((c) => <Badge key={c.id}>{c.name} {mode === "points" ? `${c.maxPoints} ${t("pts", "điểm")}` : `${c.weight}%`}</Badge>)}
        </div>
        <p className="text-base leading-6 text-text">
          {t("Paste a draft and get scored against this round's public rubric, as many times as you like. This runs alongside the normal submission and has no deadline of its own.", "Dán bản nháp để được chấm theo rubric công khai của vòng này, bao nhiêu lần tùy bạn. Việc này chạy song song với bài nộp chính thức và không có hạn chót riêng.")}
        </p>
        <label htmlFor={inputId} className="text-base font-medium">{t("Your draft", "Bản nháp của bạn")}</label>
        <textarea
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={8}
          placeholder={t("Paste your draft here", "Dán bản nháp của bạn vào đây")}
          className={`w-full resize-y ${inputBase}`}
        />
        {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
        <div className="flex gap-3">
          <Button onClick={run} disabled={busy || !draft.trim()}>{busy ? t("Reviewing…", "Đang chấm…") : review ? t("Re-review", "Chấm lại") : t("Review my draft", "Chấm bản nháp của tôi")}</Button>
          <Button variant="ghost" onClick={() => setDraft(SAMPLE)} disabled={busy}>{t("Use sample draft", "Dùng bản nháp mẫu")}</Button>
        </div>
      </div>

      {review && <ReviewDashboard review={review} runs={runs} busy={busy} onReReview={run} />}
    </div>
  );
}
