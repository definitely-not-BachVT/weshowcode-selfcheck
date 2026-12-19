"use client";

import { Badge, Button } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { aiScale, defaultBands, gradingSummary, type AiGrading, type Criterion, type Example, type ScoreBand, type ScoringConfig } from "@/lib/contests";
import { box, field, hint, lbl, numValue, RemoveButton, Req } from "./controls";

const edit = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...patch } : x));

export default function CriterionCard({
  c, cfg, onChange, onRemove, canRemove,
}: { c: Criterion; cfg: ScoringConfig; onChange: (patch: Partial<Criterion>) => void; onRemove: () => void; canRemove: boolean }) {
  const t = useT();
  const points = cfg.mode === "points";
  const scale = aiScale(c, cfg);
  const g = c.aiGrading;
  const setG = (patch: Partial<AiGrading>) => onChange({ aiGrading: { ...g, ...patch } });
  const summary = gradingSummary(g);
  const summaryText = t(summary, summary.replace("AI Rules: Default", "Luật AI: Mặc định").replace("AI Rules: Custom", "Luật AI: Tùy chỉnh").replace("instructions", "hướng dẫn").replace(/(\d+) bands?/, "$1 mức").replace(/(\d+) examples?/, "$1 ví dụ"));
  const setBand = (i: number, p: Partial<ScoreBand>) => setG({ scoreBands: edit(g.scoreBands, i, p) });
  const setExample = (i: number, p: Partial<Example>) => setG({ examples: edit(g.examples, i, p) });

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-inset p-3">
      {/* Layer 1: what participants see */}
      <div className="grid grid-cols-[minmax(0,1fr)_96px_44px] items-end gap-x-2 gap-y-2">
        <label className={lbl}>
          <span>{t("Name", "Tên")}<Req /></span>
          <input value={c.name} onChange={(e) => onChange({ name: e.target.value })} className={`${box} w-full`} />
        </label>
        <label className={lbl}>
          <span>{points ? t("Max points", "Điểm tối đa") : t("Weight (%)", "Trọng số (%)")}<Req /></span>
          <input
            type="number" min={1} max={100} value={numValue(points ? c.maxPoints : c.weight)}
            onChange={(e) => onChange(points ? { maxPoints: e.target.valueAsNumber } : { weight: e.target.valueAsNumber })}
            className={`${box} w-full`}
          />
        </label>
        <RemoveButton label={t(`Remove ${c.name || "criterion"}`, `Xóa ${c.name || "tiêu chí"}`)} onClick={onRemove} disabled={!canRemove} />
        <label className={`${lbl} col-span-3`}>
          <span>{t("What it asks (shown to participants)", "Tiêu chí hỏi gì (hiển thị cho thí sinh)")}<Req /></span>
          <input value={c.asks} onChange={(e) => onChange({ asks: e.target.value })} className={`${box} w-full`} />
        </label>
      </div>

      {/* Layer 2: organizer-only AI grading rules */}
      <details className="rounded-lg border border-border bg-surface">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[15px] font-semibold">
          <span>{t("Configure AI", "Cấu hình AI")}</span>
          <Badge tone={summary === "AI Rules: Default" ? "neutral" : "success"}>{summaryText}</Badge>
        </summary>
        <div className="flex flex-col gap-5 border-t border-border p-3">
          <label className={lbl}>
            {t("Strict grading prompt", "Lời nhắc chấm nghiêm ngặt")}
            <textarea
              rows={4} maxLength={1500} value={g.instructions} onChange={(e) => setG({ instructions: e.target.value })}
              placeholder={t("What is required for a high score, and the red flags that cost the most points.", "Cần gì để được điểm cao, và những lỗi nghiêm trọng làm mất nhiều điểm nhất.")}
              className={field}
            />
            <span className={hint}>{g.instructions.length} / 1500. {t("Only organizers see this.", "Chỉ ban tổ chức thấy mục này.")}</span>
          </label>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-[15px] font-semibold">{t("Score bands", "Các mức điểm")} ({t(`0 to ${scale}`, `0 đến ${scale}`)})</p>
              <Button variant="ghost" onClick={() => setG({ scoreBands: defaultBands(scale) })}>{t("Use suggested", "Dùng mức gợi ý")}</Button>
              <Button
                variant="dashed" disabled={g.scoreBands.length >= 6}
                onClick={() => {
                  const top = g.scoreBands.reduce((m, b) => (Number.isFinite(b.max) ? Math.max(m, b.max) : m), -1);
                  setG({ scoreBands: [...g.scoreBands, { min: Math.min(top + 1, scale), max: scale, label: "", description: "" }] });
                }}
              >
                {t("+ Add band", "+ Thêm mức")}
              </Button>
            </div>
            {g.scoreBands.length === 0 && <p className={hint}>{t(`No custom bands. The AI uses three suggested bands for a 0 to ${scale} scale.`, `Chưa có mức tùy chỉnh. AI dùng ba mức gợi ý cho thang 0 đến ${scale}.`)}</p>}
            {g.scoreBands.map((b, i) => (
              <div key={i} className="grid grid-cols-[64px_64px_minmax(0,1fr)_44px] items-end gap-x-2 gap-y-2 rounded-lg bg-inset p-2">
                <label className={lbl}>
                  <span>{t("Min", "Tối thiểu")}<Req /></span>
                  <input type="number" min={0} max={scale} value={numValue(b.min)} onChange={(e) => setBand(i, { min: e.target.valueAsNumber })} className={`${box} w-full px-2`} />
                </label>
                <label className={lbl}>
                  <span>{t("Max", "Tối đa")}<Req /></span>
                  <input type="number" min={0} max={scale} value={numValue(b.max)} onChange={(e) => setBand(i, { max: e.target.valueAsNumber })} className={`${box} w-full px-2`} />
                </label>
                <label className={lbl}>
                  <span>{t("Label", "Nhãn")}<Req /></span>
                  <input maxLength={40} value={b.label} onChange={(e) => setBand(i, { label: e.target.value })} className={`${box} w-full`} />
                </label>
                <RemoveButton label={t(`Remove band ${i + 1}`, `Xóa mức ${i + 1}`)} onClick={() => setG({ scoreBands: g.scoreBands.filter((_, j) => j !== i) })} />
                <label className={`${lbl} col-span-4`}>
                  {t("What this level looks like", "Mức này trông như thế nào")}
                  <input maxLength={300} value={b.description} onChange={(e) => setBand(i, { description: e.target.value })} className={`${box} w-full`} />
                </label>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-[15px] font-semibold">{t("Calibration examples", "Ví dụ hiệu chỉnh")}</p>
              <Button
                variant="dashed" disabled={g.examples.length >= 5}
                onClick={() => setG({ examples: [...g.examples, { sampleInput: "", expectedScore: Math.round(scale / 2), rationale: "" }] })}
              >
                {t("+ Add example", "+ Thêm ví dụ")}
              </Button>
            </div>
            {g.examples.length === 0 && <p className={hint}>{t("Examples show the AI how you score. Add a sample excerpt, the score it deserves, and why.", "Ví dụ giúp AI hiểu cách bạn chấm. Thêm một đoạn trích mẫu, điểm xứng đáng và lý do.")}</p>}
            {g.examples.map((ex, i) => (
              <div key={i} className="grid grid-cols-[96px_minmax(0,1fr)_44px] items-end gap-x-2 gap-y-2 rounded-lg bg-inset p-2">
                <label className={`${lbl} col-span-3`}>
                  <span>{t("Sample submission excerpt", "Đoạn trích bài nộp mẫu")}<Req /></span>
                  <textarea rows={3} maxLength={1500} value={ex.sampleInput} onChange={(e) => setExample(i, { sampleInput: e.target.value })} className={field} />
                </label>
                <label className={lbl}>
                  <span>{t("Expected score", "Điểm kỳ vọng")}<Req /></span>
                  <input
                    type="number" min={0} max={scale} value={numValue(ex.expectedScore)}
                    onChange={(e) => setExample(i, { expectedScore: e.target.valueAsNumber })} className={`${box} w-full`}
                  />
                </label>
                <label className={lbl}>
                  {t("Rationale", "Lý do")}
                  <input maxLength={300} value={ex.rationale} onChange={(e) => setExample(i, { rationale: e.target.value })} className={`${box} w-full`} />
                </label>
                <RemoveButton label={t(`Remove example ${i + 1}`, `Xóa ví dụ ${i + 1}`)} onClick={() => setG({ examples: g.examples.filter((_, j) => j !== i) })} />
              </div>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
