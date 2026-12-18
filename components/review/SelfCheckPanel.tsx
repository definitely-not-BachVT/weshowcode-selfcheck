"use client";

import { useState } from "react";
import ReviewDashboard, { type Run } from "@/components/review/ReviewDashboard";
import { Badge, Button, Overline } from "@/components/ui";
import type { PublicCriterion, ScoringMode } from "@/lib/contests";
import type { Review } from "@/lib/review";

const SAMPLE = `Our prototype adds an AI Self-Check to the hustlyspace submission flow. Instead of a chatbot, organizers publish a rubric and participants can score a draft as many times as they like.
We observed that the Categories filter shows 0 contests, and 3 organizers had mismatched round dates.
Build plan: month 1 the review gate, month 2 the organizer dashboard, month 3 team boards. We use synthetic data only.`;

export default function SelfCheckPanel({ competitionId, roundId, mode, criteria }: { competitionId: string; roundId: string; mode: ScoringMode; criteria: PublicCriterion[] }) {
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
      if (!res.ok) throw new Error(data.error ?? "Review failed. Try again.");
      setReview(data);
      setRuns((r) => [...r, { score: data.total, when: r.length ? "Just now" : "Today" }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Review failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-e1">
        <div className="flex flex-wrap items-center gap-2">
          <Overline>AI Self-Check</Overline>
          {criteria.map((c) => <Badge key={c.id}>{c.name} {mode === "points" ? `${c.maxPoints} pts` : `${c.weight}%`}</Badge>)}
        </div>
        <p className="text-base leading-6 text-slate-600">
          Paste a draft and get scored against this round&apos;s public rubric, as many times as you like. This runs alongside the
          normal submission and has no deadline of its own.
        </p>
        <label htmlFor={inputId} className="text-base font-medium">Your draft</label>
        <textarea
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={8}
          placeholder="Paste your draft here"
          className="w-full resize-y rounded-lg border border-slate-200 p-3 text-base leading-6 placeholder:text-slate-400"
        />
        {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
        <div className="flex gap-3">
          <Button onClick={run} disabled={busy || !draft.trim()}>{busy ? "Reviewing…" : review ? "Re-review" : "Review my draft"}</Button>
          <Button variant="ghost" onClick={() => setDraft(SAMPLE)} disabled={busy}>Use sample draft</Button>
        </div>
      </div>

      {review && <ReviewDashboard review={review} runs={runs} busy={busy} onReReview={run} />}
    </div>
  );
}
