"use client";

import { Badge } from "@/components/ui";
import { useLang, useT } from "@/lib/i18n";
import { dueLabel, dueState, PRIORITY_LABEL, PRIORITY_VI } from "@/lib/workspaceView";
import { PRIORITIES, type Priority, type Task } from "@/lib/workspace";

const PRIORITY_TONE: Record<Priority, string> = { urgent: "bg-bad-bg text-bad-text", high: "bg-warn-bg text-warn-text", medium: "border border-border bg-inset text-text", low: "border border-border bg-inset text-text" };

export default function TaskCard({
  task, assignee, criteria, now, onOpen, onPriority, onDragStart, onDragEnd,
}: { task: Task; assignee?: string; criteria: string[]; now: number; onOpen: () => void; onPriority: (p: Priority) => void; onDragStart: () => void; onDragEnd: () => void }) {
  const t = useT(), vi = useLang() === "vi";
  const state = now ? dueState(task, now) : null;
  const subs = task.subtasks.length;
  const subsDone = task.subtasks.filter((s) => s.done).length;

  return (
    <li
      draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; onDragStart(); }}
      onDragEnd={onDragEnd}
      className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3 md:cursor-grab md:active:cursor-grabbing"
    >
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className={`min-h-6 flex-1 text-left text-base font-medium leading-6 underline decoration-dotted decoration-muted underline-offset-4 hover:decoration-solid ${task.status === "done" ? "text-muted" : "text-foreground"}`}>
          {task.title}
        </button>
      </div>
      {task.description && <p className="line-clamp-2 whitespace-pre-line text-[13px] leading-[18px] text-text">{task.description}</p>}
      {criteria.length > 0 && <div className="flex flex-wrap gap-1.5">{criteria.map((c) => <Badge key={c}>{c}</Badge>)}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-muted">
        {task.due && now > 0 && (state === "overdue" ? <Badge tone="danger">{dueLabel(task, now, vi)}</Badge> : state === "soon" ? <Badge tone="warning">{dueLabel(task, now, vi)}</Badge> : <span>{dueLabel(task, now, vi)}</span>)}
        {assignee && <span>{assignee}</span>}
        {subs > 0 && <span>{subsDone}/{subs} {t("subtasks", "việc nhỏ")}</span>}
      </div>
      <div>
        <select
          value={task.priority} onChange={(e) => onPriority(e.target.value as Priority)} aria-label={t(`Priority of "${task.title}"`, `Độ ưu tiên của "${task.title}"`)}
          className={`min-h-11 shrink-0 cursor-pointer rounded-full px-3 text-[13px] font-medium ${PRIORITY_TONE[task.priority]}`}
        >
          {PRIORITIES.map((p) => <option key={p} value={p}>{t(PRIORITY_LABEL[p], PRIORITY_VI[p])}</option>)}
        </select>
      </div>
    </li>
  );
}
