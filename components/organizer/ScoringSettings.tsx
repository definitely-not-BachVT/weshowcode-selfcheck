"use client";

import type { ScoringConfig, Strictness } from "@/lib/contests";
import { useT } from "@/lib/i18n";
import { field, hint, lbl, Segmented } from "./controls";

const STRICTNESS: { value: Strictness; en: string; vi: string }[] = [
  { value: "lenient", en: "Lenient", vi: "Dễ" },
  { value: "balanced", en: "Balanced", vi: "Vừa" },
  { value: "strict", en: "Strict", vi: "Khắt khe" },
];

export default function ScoringSettings({ value, onChange }: { value: ScoringConfig; onChange: (v: ScoringConfig) => void }) {
  const t = useT();
  const set = (patch: Partial<ScoringConfig>) => onChange({ ...value, ...patch });
  const weighted = value.mode === "weighted_percentage";

  return (
    <section aria-label={t("Scoring settings", "Cài đặt chấm điểm")} className="flex flex-col gap-4 rounded-xl bg-inset p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="mr-auto text-base font-medium">{t("Scoring mode", "Chế độ chấm điểm")}</p>
        <Segmented
          label={t("Scoring mode", "Chế độ chấm điểm")} value={value.mode} onChange={(mode) => set({ mode })}
          options={[{ value: "weighted_percentage", label: t("Weighted (%)", "Theo trọng số (%)") }, { value: "points", label: t("Points", "Theo điểm") }]}
        />
      </div>
      <p className={hint}>
        {weighted
          ? t(`Each criterion has a weight and the weights add up to 100%. The AI scores each one on a 0 to ${value.scaleMax} scale, then the score is multiplied by the weight.`, `Mỗi tiêu chí có một trọng số và tổng trọng số là 100%. AI chấm từng tiêu chí theo thang 0 đến ${value.scaleMax}, rồi nhân với trọng số.`)
          : t("Each criterion has its own max points. The AI scores each one up to that maximum, and the round total is the sum.", "Mỗi tiêu chí có điểm tối đa riêng. AI chấm từng tiêu chí tới mức tối đa đó, và tổng điểm của vòng là tổng các tiêu chí.")}
      </p>
      {weighted && (
        <label className={`${lbl} max-w-[200px]`}>
          {t("Judge scale", "Thang chấm")}
          <select value={value.scaleMax} onChange={(e) => set({ scaleMax: Number(e.target.value) })} className={field}>
            <option value={10}>{t("0 to 10", "0 đến 10")}</option>
            <option value={100}>{t("0 to 100", "0 đến 100")}</option>
          </select>
        </label>
      )}

      <details className="rounded-lg border border-border bg-surface">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 px-4 py-2 text-base font-medium">
          <span className="mr-auto">{t("Global AI instructions", "Hướng dẫn chung cho AI")}</span>
          <span className={hint}>{(() => { const s = STRICTNESS.find((x) => x.value === value.strictness); return s ? t(s.en, s.vi) : ""; })()}{value.globalPrompt.trim() ? t(" · custom context", " · có bối cảnh riêng") : ""}</span>
        </summary>
        <div className="flex flex-col gap-4 border-t border-border p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="mr-auto text-base font-medium">{t("Strictness", "Độ khắt khe")}</p>
            <Segmented label={t("Strictness", "Độ khắt khe")} value={value.strictness} options={STRICTNESS.map((s) => ({ value: s.value, label: t(s.en, s.vi) }))} onChange={(strictness) => set({ strictness })} />
          </div>
          <label className={lbl}>
            {t("Context for the AI judge", "Bối cảnh cho AI chấm")}
            <textarea
              rows={4} value={value.globalPrompt} maxLength={2000} onChange={(e) => set({ globalPrompt: e.target.value })}
              placeholder={t("Who the judge is, general scoring principles, and the tone of the feedback.", "Giám khảo là ai, nguyên tắc chấm chung và giọng điệu của nhận xét.")}
              className={field}
            />
            <span className={hint}>{value.globalPrompt.length} / 2000. {t("Only organizers see this.", "Chỉ ban tổ chức thấy mục này.")}</span>
          </label>
        </div>
      </details>
    </section>
  );
}
