"use client";

import { useState } from "react";
import ReviewDashboard, { type Run } from "@/components/review/ReviewDashboard";
import { Badge, Button, Overline } from "@/components/ui";
import type { Review } from "@/lib/review";

const SAMPLE = `Our prototype adds an AI Self-Check to the hustlyspace submission flow. Instead of a chatbot, organizers publish a rubric and participants can score a draft as many times as they like.
We observed that the Categories filter shows 0 contests, and 3 organizers had mismatched round dates.
Build plan: month 1 the review gate, month 2 the organizer dashboard, month 3 team boards. We use synthetic data only.`;

export default function SubmitPage() {
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft }) });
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
    <div className="flex flex-col gap-8">
      {/* Sample contest context, styled after hustlyspace listing cards */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-e1">
        <div className="mr-auto">
          <p className="text-base font-medium leading-6">HACK@HUSTLY 2026</p>
          <p className="text-[13px] font-medium leading-[18px] text-slate-400">hustlyspace · Closes 19/12/2026 23:59</p>
        </div>
        <Badge tone="success">Open</Badge>
        <Badge>Hackathon</Badge>
        <Badge>Team 1-2</Badge>
        <Badge tone="blue">Self-Check on</Badge>
      </div>

      <div className="flex max-w-[720px] flex-col gap-3">
        <Overline>AI Self-Check</Overline>
        <h1 className="font-display text-[44px] font-extrabold leading-[52px] tracking-[-0.03em]">Check your draft before you submit</h1>
        <p className="text-lg leading-7 text-slate-600">
          Paste a draft and get scored against the public rubric, as many times as you like. This runs alongside the normal
          submission and has no deadline of its own.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-e1">
        <label htmlFor="draft" className="text-base font-medium">Your draft</label>
        <textarea
          id="draft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={8}
          placeholder="Paste your founder memo here"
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
