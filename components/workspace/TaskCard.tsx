"use client";

import type { DragEvent, ReactNode } from "react";
import { Badge } from "@/components/ui";
import { useLang, useT } from "@/lib/i18n";
import { dueLabel, dueState, initials, PRIORITY_LABEL, PRIORITY_VI } from "@/lib/workspaceView";
import { PRIORITIES, type Priority, type Task } from "@/lib/workspace";

const PRIORITY_TONE: Record<Priority, string> = { urgent: "bg-bad-bg text-bad-text", high: "bg-warn-bg text-warn-text", medium: "border border-border bg-inset text-text", low: "border border-border bg-inset text-text" };
// A thin bar on top, like a Trello label, only where it matters; the text of the priority is in the pill below.
const PRIORITY_BAR: Partial<Record<Priority, string>> = { urgent: "bg-bad", high: "bg-warn" };

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const Meta = ({ icon, label, children }: { icon: string; label: string; children?: ReactNode }) => (
  <span className="inline-flex items-center gap-1" title={label}><Icon d={icon} /><span className="sr-only">{label}: </span>{children}</span>
);

export default function TaskCard({
  task, assignee, criteria, now, done, fresh, onOpen, onPriority, onDragStart, onDragEnd, onDragOverCard, onKeyMove,
}: { task: Task; assignee?: string; criteria: string[]; now: number; done: ReadonlySet<string>; fresh: boolean; onKeyMove: (key: string) => void; onOpen: () => void; onPriority: (p: Priority) => void; onDragStart: () => void; onDragEnd: () => void; onDragOverCard: (e: DragEvent<HTMLLIElement>) => void }) {
  const t = useT(), vi = useLang() === "vi";
  const state = now ? dueState(task, now, done) : null;
  const subs = task.subtasks.length;
  const subsDone = task.subtasks.filter((s) => s.done).length;
  const comments = task.comments?.length ?? 0;
  const bar = PRIORITY_BAR[task.priority];

  return (
    <li
      id={`card-${task.id}`} draggable onClick={onOpen} onDragOver={onDragOverCard} onDragEnd={onDragEnd}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; onDragStart(); }}
      className={`press flex cursor-pointer flex-col gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 hover:border-border-strong md:cursor-grab md:active:cursor-grabbing ${fresh ? "enter" : ""}`}
    >
      {bar && <span aria-hidden className={`h-1 w-10 rounded-full ${bar}`} />}
      <button
        type="button" onKeyDown={(e) => { if (e.shiftKey && e.key.startsWith("Arrow")) { e.preventDefault(); onKeyMove(e.key); } }}
        className={`text-left text-[15px] font-medium leading-5 ${done.has(task.status) ? "text-muted" : "text-foreground"}`}
      >{task.title}</button>
      {criteria.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {criteria.slice(0, 2).map((c) => <Badge key={c}>{c}</Badge>)}
          {criteria.length > 2 && <span className="self-center text-[13px] font-medium text-muted">+{criteria.length - 2}</span>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-medium text-muted">
        <select
          value={task.priority} onChange={(e) => onPriority(e.target.value as Priority)} onClick={(e) => e.stopPropagation()}
          aria-label={t(`Priority of "${task.title}"`, `Độ ưu tiên của "${task.title}"`)}
          className={`min-h-7 cursor-pointer appearance-none rounded-full px-2.5 text-[13px] font-medium [@media(pointer:coarse)]:min-h-11 ${PRIORITY_TONE[task.priority]}`}
        >
          {PRIORITIES.map((p) => <option key={p} value={p}>{t(PRIORITY_LABEL[p], PRIORITY_VI[p])}</option>)}
        </select>
        {task.due && now > 0 && (state === "overdue" ? <Badge tone="danger">{dueLabel(task, now, vi, done)}</Badge> : state === "soon" ? <Badge tone="warning">{dueLabel(task, now, vi, done)}</Badge> : <span>{dueLabel(task, now, vi, done)}</span>)}
        {task.description && <Meta icon="M4 6h16M4 12h16M4 18h10" label={t("Has a description", "Có mô tả")} />}
        {subs > 0 && <Meta icon="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" label={t("Subtasks done", "Việc nhỏ đã xong")}>{subsDone}/{subs}</Meta>}
        {comments > 0 && <Meta icon="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" label={t("Comments", "Bình luận")}>{comments}</Meta>}
        {assignee && <span title={assignee} className="ml-auto inline-flex size-6 items-center justify-center rounded-full bg-inset text-[11px] font-semibold text-text"><span aria-hidden>{initials(assignee)}</span><span className="sr-only">{t("Assigned to", "Giao cho")} {assignee}</span></span>}
      </div>
    </li>
  );
}
