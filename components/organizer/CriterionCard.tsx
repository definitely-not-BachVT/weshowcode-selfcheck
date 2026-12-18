"use client";

import { Badge, Button } from "@/components/ui";
import { aiScale, defaultBands, gradingSummary, type AiGrading, type Criterion, type Example, type ScoreBand, type ScoringConfig } from "@/lib/contests";
import { box, field, hint, lbl, numValue, RemoveButton, Req } from "./controls";

const edit = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...patch } : x));

export default function CriterionCard({
  c, cfg, onChange, onRemove, canRemove,
}: { c: Criterion; cfg: ScoringConfig; onChange: (patch: Partial<Criterion>) => void; onRemove: () => void; canRemove: boolean }) {
  const points = cfg.mode === "points";
  const scale = aiScale(c, cfg);
  const g = c.aiGrading;
  const setG = (patch: Partial<AiGrading>) => onChange({ aiGrading: { ...g, ...patch } });
  const summary = gradingSummary(g);
  const setBand = (i: number, p: Partial<ScoreBand>) => setG({ scoreBands: edit(g.scoreBands, i, p) });
  const setExample = (i: number, p: Partial<Example>) => setG({ examples: edit(g.examples, i, p) });

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-inset p-3">
      {/* Layer 1: what participants see */}
      <div className="grid grid-cols-[minmax(0,1fr)_96px_44px] items-end gap-x-2 gap-y-2">
        <label className={lbl}>
          <span>Name<Req /></span>
          <input value={c.name} onChange={(e) => onChange({ name: e.target.value })} className={`${box} w-full`} />
        </label>
        <label className={lbl}>
          <span>{points ? "Max points" : "Weight (%)"}<Req /></span>
          <input
            type="number" min={1} max={100} value={numValue(points ? c.maxPoints : c.weight)}
            onChange={(e) => onChange(points ? { maxPoints: e.target.valueAsNumber } : { weight: e.target.valueAsNumber })}
            className={`${box} w-full`}
          />
        </label>
        <RemoveButton label={`Remove ${c.name || "criterion"}`} onClick={onRemove} disabled={!canRemove} />
        <label className={`${lbl} col-span-3`}>
          <span>What it asks (shown to participants)<Req /></span>
          <input value={c.asks} onChange={(e) => onChange({ asks: e.target.value })} className={`${box} w-full`} />
        </label>
      </div>

      {/* Layer 2: organizer-only AI grading rules */}
      <details className="rounded-lg border border-border bg-surface">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[15px] font-semibold">
          <span>Configure AI</span>
          <Badge tone={summary === "AI Rules: Default" ? "neutral" : "success"}>{summary}</Badge>
        </summary>
        <div className="flex flex-col gap-5 border-t border-border p-3">
          <label className={lbl}>
            Strict grading prompt
            <textarea
              rows={4} maxLength={1500} value={g.instructions} onChange={(e) => setG({ instructions: e.target.value })}
              placeholder="What is required for a high score, and the red flags that cost the most points."
              className={field}
            />
            <span className={hint}>{g.instructions.length} / 1500. Only organizers see this.</span>
          </label>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-[15px] font-semibold">Score bands (0 to {scale})</p>
              <Button variant="ghost" onClick={() => setG({ scoreBands: defaultBands(scale) })}>Use suggested</Button>
              <Button
                variant="dashed" disabled={g.scoreBands.length >= 6}
                onClick={() => {
                  const top = g.scoreBands.reduce((m, b) => (Number.isFinite(b.max) ? Math.max(m, b.max) : m), -1);
                  setG({ scoreBands: [...g.scoreBands, { min: Math.min(top + 1, scale), max: scale, label: "", description: "" }] });
                }}
              >
                + Add band
              </Button>
            </div>
            {g.scoreBands.length === 0 && <p className={hint}>No custom bands. The AI uses three suggested bands for a 0 to {scale} scale.</p>}
            {g.scoreBands.map((b, i) => (
              <div key={i} className="grid grid-cols-[64px_64px_minmax(0,1fr)_44px] items-end gap-x-2 gap-y-2 rounded-lg bg-inset p-2">
                <label className={lbl}>
                  <span>Min<Req /></span>
                  <input type="number" min={0} max={scale} value={numValue(b.min)} onChange={(e) => setBand(i, { min: e.target.valueAsNumber })} className={`${box} w-full px-2`} />
                </label>
                <label className={lbl}>
                  <span>Max<Req /></span>
                  <input type="number" min={0} max={scale} value={numValue(b.max)} onChange={(e) => setBand(i, { max: e.target.valueAsNumber })} className={`${box} w-full px-2`} />
                </label>
                <label className={lbl}>
                  <span>Label<Req /></span>
                  <input maxLength={40} value={b.label} onChange={(e) => setBand(i, { label: e.target.value })} className={`${box} w-full`} />
                </label>
                <RemoveButton label={`Remove band ${i + 1}`} onClick={() => setG({ scoreBands: g.scoreBands.filter((_, j) => j !== i) })} />
                <label className={`${lbl} col-span-4`}>
                  What this level looks like
                  <input maxLength={300} value={b.description} onChange={(e) => setBand(i, { description: e.target.value })} className={`${box} w-full`} />
                </label>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-[15px] font-semibold">Calibration examples</p>
              <Button
                variant="dashed" disabled={g.examples.length >= 5}
                onClick={() => setG({ examples: [...g.examples, { sampleInput: "", expectedScore: Math.round(scale / 2), rationale: "" }] })}
              >
                + Add example
              </Button>
            </div>
            {g.examples.length === 0 && <p className={hint}>Examples show the AI how you score. Add a sample excerpt, the score it deserves, and why.</p>}
            {g.examples.map((ex, i) => (
              <div key={i} className="grid grid-cols-[96px_minmax(0,1fr)_44px] items-end gap-x-2 gap-y-2 rounded-lg bg-inset p-2">
                <label className={`${lbl} col-span-3`}>
                  <span>Sample submission excerpt<Req /></span>
                  <textarea rows={3} maxLength={1500} value={ex.sampleInput} onChange={(e) => setExample(i, { sampleInput: e.target.value })} className={field} />
                </label>
                <label className={lbl}>
                  <span>Expected score<Req /></span>
                  <input
                    type="number" min={0} max={scale} value={numValue(ex.expectedScore)}
                    onChange={(e) => setExample(i, { expectedScore: e.target.valueAsNumber })} className={`${box} w-full`}
                  />
                </label>
                <label className={lbl}>
                  Rationale
                  <input maxLength={300} value={ex.rationale} onChange={(e) => setExample(i, { rationale: e.target.value })} className={`${box} w-full`} />
                </label>
                <RemoveButton label={`Remove example ${i + 1}`} onClick={() => setG({ examples: g.examples.filter((_, j) => j !== i) })} />
              </div>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
