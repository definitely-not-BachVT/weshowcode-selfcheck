"use client";

import { useState } from "react";
import { Badge, Button, inputBase, type Tone } from "@/components/ui";
import { taskFromTemplate, type Task, type TemplateTask } from "@/lib/workspace";
import { useT } from "@/lib/i18n";
import type { Level, PlanReview } from "@/lib/planAi";

type Criterion = { id: string; name: string };
type Result = { kind: "suggest"; tasks: TemplateTask[]; source: string; added: number[] } | { kind: "review"; review: PlanReview };
const LEVEL: Record<Level, { tone: Tone; label: [string, string] }> = { none: { tone: "danger", label: ["Not covered", "Chưa được đề cập"] }, partial: { tone: "warning", label: ["Partly covered", "Đề cập một phần"] }, good: { tone: "success", label: ["Covered", "Đã đề cập"] } };

export default function AiPlanPanel({ id, deadline, now, criteria, onAdd }: { id: string; deadline: number | null; now: number; criteria: Criterion[]; onAdd: (tasks: Task[]) => void }) {
  const tr = useT();
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState<"suggest" | "review" | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const name = (cid: string) => criteria.find((c) => c.id === cid)?.name ?? cid;

  async function run(mode: "suggest" | "review") {
    setBusy(mode); setError(""); setResult(null);
    try {
      const res = await fetch(`/api/workspaces/${id}/ai`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, idea }) });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? tr("The AI could not answer. Try again.", "AI chưa trả lời được. Hãy thử lại."));
      setResult(mode === "suggest" ? { kind: "suggest", tasks: data.tasks, source: data.source, added: [] } : { kind: "review", review: data });
    } catch (e) { setError(e instanceof Error ? e.message : tr("The AI could not answer. Try again.", "AI chưa trả lời được. Hãy thử lại.")); }
    finally { setBusy(null); }
  }

  // Suggested tasks get their due date from the round's deadline, like the starter tasks do.
  function add(indexes: number[]) {
    if (result?.kind !== "suggest") return;
    const known = new Set(criteria.map((c) => c.id)), end = deadline ? new Date(deadline) : null;
    onAdd(indexes.map((i) => taskFromTemplate(result.tasks[i], end, known, now)));
    setResult({ ...result, added: [...result.added, ...indexes] });
  }

  return (
    <section aria-labelledby="ai-h" className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
      <div>
        <h2 id="ai-h" className="text-[15px] font-semibold">{tr("AI planning help", "AI hỗ trợ lập kế hoạch")}</h2>
        <p className="text-[13px] font-medium text-muted">{tr("Suggestions and feedback only. The team decides, and nothing is added unless you choose it.", "Chỉ là gợi ý và nhận xét. Nhóm quyết định, và không có gì được thêm nếu bạn không chọn.")}</p>
      </div>
      <label className="flex flex-col gap-1 text-[13px] font-medium text-text">
        {tr("Your idea in a few lines (optional)", "Ý tưởng của bạn trong vài dòng (không bắt buộc)")}
        <textarea value={idea} maxLength={2000} rows={3} onChange={(e) => setIdea(e.target.value)} className={`w-full ${inputBase}`} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run("suggest")} disabled={!!busy}>{busy === "suggest" ? tr("Thinking…", "Đang nghĩ…") : tr("Suggest tasks", "Gợi ý việc")}</Button>
        <Button variant="secondary" onClick={() => run("review")} disabled={!!busy}>{busy === "review" ? tr("Reviewing…", "Đang xem xét…") : tr("Review my plan", "Xem xét kế hoạch")}</Button>
      </div>
      <div aria-live="polite">
        {error && <p role="alert" className="text-[15px] font-medium text-bad-text">{error}</p>}
        {result?.kind === "suggest" && (
          <div className="flex flex-col gap-2">
            {result.source === "simulated" && <p className="text-[13px] font-medium text-muted">{tr("Simulated answer: no AI key is set, so these come from the gaps on your board.", "Câu trả lời mô phỏng: chưa đặt khóa AI nên các gợi ý này lấy từ những chỗ còn thiếu trên bảng của bạn.")}</p>}
            <ul className="flex flex-col gap-2">
              {result.tasks.map((t, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-inset p-3">
                  <span className="mr-auto min-w-0 text-[15px] font-medium">{t.title}</span>
                  {t.criterionIds.map((c) => <Badge key={c}>{name(c)}</Badge>)}
                  <Button variant="secondary" disabled={result.added.includes(i)} onClick={() => add([i])} aria-label={tr(`Add task: ${t.title}`, `Thêm việc: ${t.title}`)}>{result.added.includes(i) ? tr("Added", "Đã thêm") : tr("Add", "Thêm")}</Button>
                </li>
              ))}
            </ul>
            <div><Button variant="ghost" disabled={result.added.length === result.tasks.length} onClick={() => add(result.tasks.map((_, i) => i).filter((i) => !result.added.includes(i)))}>{tr("Add all to To Do", "Thêm tất cả vào Cần làm")}</Button></div>
          </div>
        )}
        {result?.kind === "review" && (
          <div className="flex flex-col gap-4">
            {result.review.source === "simulated" && <p className="text-[13px] font-medium text-muted">{tr("Simulated answer: no AI key is set, so this only counts the tasks tagged to each criterion.", "Câu trả lời mô phỏng: chưa đặt khóa AI nên chỉ đếm số việc được gắn với từng tiêu chí.")}</p>}
            <ul className="flex flex-col gap-2">
              {result.review.coverage.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2 text-[15px]">
                  <Badge tone={LEVEL[c.level].tone}>{tr(...LEVEL[c.level].label)}</Badge>
                  <span className="font-medium">{c.name}</span>
                  {c.note && <span className="text-text">{c.note}</span>}
                </li>
              ))}
            </ul>
            {[[tr("Risks", "Rủi ro"), result.review.risks], [tr("Next steps", "Bước tiếp theo"), result.review.advice]].map(([title, items]) => (items as string[]).length > 0 && (
              <div key={title as string}>
                <h3 className="text-[13px] font-semibold text-muted">{title as string}</h3>
                <ul className="mt-1 list-disc pl-5 text-[15px] text-text">{(items as string[]).map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
