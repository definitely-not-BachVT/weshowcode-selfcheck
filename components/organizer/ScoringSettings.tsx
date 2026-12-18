"use client";

import type { ScoringConfig, Strictness } from "@/lib/contests";
import { field, hint, lbl, Segmented } from "./controls";

const STRICTNESS: { value: Strictness; label: string }[] = [
  { value: "lenient", label: "Lenient" },
  { value: "balanced", label: "Balanced" },
  { value: "strict", label: "Strict" },
];

export default function ScoringSettings({ value, onChange }: { value: ScoringConfig; onChange: (v: ScoringConfig) => void }) {
  const set = (patch: Partial<ScoringConfig>) => onChange({ ...value, ...patch });
  const weighted = value.mode === "weighted_percentage";

  return (
    <section aria-label="Scoring settings" className="flex flex-col gap-4 rounded-xl bg-soft p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="mr-auto text-base font-medium">Scoring mode</p>
        <Segmented
          label="Scoring mode" value={value.mode} onChange={(mode) => set({ mode })}
          options={[{ value: "weighted_percentage", label: "Weighted (%)" }, { value: "points", label: "Points" }]}
        />
      </div>
      <p className={hint}>
        {weighted
          ? `Each criterion has a weight and the weights add up to 100%. The AI scores each one on a 0 to ${value.scaleMax} scale, then the score is multiplied by the weight.`
          : "Each criterion has its own max points. The AI scores each one up to that maximum, and the round total is the sum."}
      </p>
      {weighted && (
        <label className={`${lbl} max-w-[200px]`}>
          Judge scale
          <select value={value.scaleMax} onChange={(e) => set({ scaleMax: Number(e.target.value) })} className={field}>
            <option value={10}>0 to 10</option>
            <option value={100}>0 to 100</option>
          </select>
        </label>
      )}

      <details className="rounded-lg border border-slate-200 bg-white">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 px-4 py-2 text-base font-medium">
          <span className="mr-auto">Global AI instructions</span>
          <span className={hint}>{STRICTNESS.find((s) => s.value === value.strictness)?.label}{value.globalPrompt.trim() ? " · custom context" : ""}</span>
        </summary>
        <div className="flex flex-col gap-4 border-t border-slate-200 p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="mr-auto text-base font-medium">Strictness</p>
            <Segmented label="Strictness" value={value.strictness} options={STRICTNESS} onChange={(strictness) => set({ strictness })} />
          </div>
          <label className={lbl}>
            Context for the AI judge
            <textarea
              rows={4} value={value.globalPrompt} maxLength={2000} onChange={(e) => set({ globalPrompt: e.target.value })}
              placeholder="Who the judge is, general scoring principles, and the tone of the feedback."
              className={field}
            />
            <span className={hint}>{value.globalPrompt.length} / 2000. Only organizers see this.</span>
          </label>
        </div>
      </details>
    </section>
  );
}
