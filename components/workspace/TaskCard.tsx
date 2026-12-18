"use client";

import { Badge } from "@/components/ui";
import { dueLabel, dueState, PRIORITY_LABEL, STATUS_LABEL } from "@/lib/workspaceView";
import { STATUSES, type Task } from "@/lib/workspace";

const Arrow = ({ dir }: { dir: "left" | "right" }) => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
  </svg>
);
const moveBtn = "inline-flex size-11 items-center justify-center rounded-full border border-border-strong text-text transition-colors hover:bg-inset hover:text-foreground";

export default function TaskCard({
  task, assignee, criteria, now, onOpen, onMove,
}: { task: Task; assignee?: string; criteria: string[]; now: number; onOpen: () => void; onMove: (to: Task["status"]) => void }) {
  const i = STATUSES.indexOf(task.status);
  const prev = STATUSES[i - 1], next = STATUSES[i + 1];
  const state = now ? dueState(task, now) : null;
  const subs = task.subtasks.length;
  const subsDone = task.subtasks.filter((s) => s.done).length;

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3">
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className={`min-h-6 flex-1 text-left text-base font-medium leading-6 hover:underline ${task.status === "done" ? "text-muted" : "text-foreground"}`}>
          {task.title}
        </button>
        <Badge tone={task.priority === "urgent" ? "danger" : task.priority === "high" ? "warning" : "neutral"}>{PRIORITY_LABEL[task.priority]}</Badge>
      </div>
      {criteria.length > 0 && <div className="flex flex-wrap gap-1.5">{criteria.map((c) => <Badge key={c}>{c}</Badge>)}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-muted">
        {task.due && now > 0 && (state === "overdue" ? <Badge tone="danger">{dueLabel(task, now)}</Badge> : state === "soon" ? <Badge tone="warning">{dueLabel(task, now)}</Badge> : <span>{dueLabel(task, now)}</span>)}
        {assignee && <span>{assignee}</span>}
        {subs > 0 && <span>{subsDone}/{subs} subtasks</span>}
      </div>
      <div className="flex justify-end gap-2">
        {prev && <button type="button" className={moveBtn} aria-label={`Move "${task.title}" back to ${STATUS_LABEL[prev]}`} onClick={() => onMove(prev)}><Arrow dir="left" /></button>}
        {next && <button type="button" className={moveBtn} aria-label={`Move "${task.title}" forward to ${STATUS_LABEL[next]}`} onClick={() => onMove(next)}><Arrow dir="right" /></button>}
      </div>
    </li>
  );
}
