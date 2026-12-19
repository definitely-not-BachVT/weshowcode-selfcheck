"use client";

import { useEffect, useRef, useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { lbl, Req, RemoveButton } from "@/components/organizer/controls";
import { fromLocalInput, PRIORITY_LABEL, STATUS_LABEL, toLocalInput } from "@/lib/workspaceView";
import { MAX_DESCRIPTION, PRIORITIES, STATUSES, type Member, type Priority, type Status, type Task } from "@/lib/workspace";

const field = `w-full ${inputBase}`;

// Edit one task in a native <dialog>: it traps focus, closes on Esc and returns focus to where it was opened.
export default function TaskDialog({
  task, isNew, members, criteria, onSave, onDelete, onClose,
}: { task: Task; isNew: boolean; members: Member[]; criteria: { id: string; name: string }[]; onSave: (t: Task) => void; onDelete: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [status, setStatus] = useState<Status>(task.status);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [due, setDue] = useState(toLocalInput(task.due));
  const [assigneeId, setAssigneeId] = useState(task.assigneeId ?? "");
  const [criterionIds, setCriterionIds] = useState(task.criterionIds);
  const [subtasks, setSubtasks] = useState(task.subtasks);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => { ref.current?.showModal(); }, []);

  function save() {
    const t = title.trim();
    if (!t) return setError("Give the task a title.");
    onSave({ ...task, title: t, description: description.trim() || undefined, status, priority, due: fromLocalInput(due), assigneeId: assigneeId || undefined, criterionIds, subtasks: subtasks.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() })) });
  }

  return (
    <dialog
      ref={ref} onClose={onClose} aria-labelledby="task-dialog-title"
      className="m-auto max-h-[90vh] w-[min(560px,calc(100vw-32px))] overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-foreground backdrop:bg-black/60"
    >
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
        <h2 id="task-dialog-title" className="font-display text-xl font-bold">{isNew ? "New task" : "Edit task"}</h2>
        <label className={lbl}>
          <span>Title<Req /></span>
          <input autoFocus value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); setError(""); }} aria-invalid={!!error} aria-describedby={error ? "task-title-error" : undefined} className={field} />
          {error && <span id="task-title-error" role="alert" className="text-bad-text">{error}</span>}
        </label>
        <label className={lbl}>
          Description
          <textarea value={description} maxLength={MAX_DESCRIPTION} rows={4} onChange={(e) => setDescription(e.target.value)} aria-describedby="task-desc-count" placeholder="What does done look like? Links, notes, constraints." className={`${field} resize-y`} />
          <span id="task-desc-count" className="text-[13px] text-muted">{description.length}/{MAX_DESCRIPTION}</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={lbl}>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={field}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
          </label>
          <label className={lbl}>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={field}>{PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}</select>
          </label>
          <label className={lbl}>
            Due
            <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
          </label>
          <label className={lbl}>
            Assigned to
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className={field}>
              <option value="">Nobody yet</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        </div>

        {criteria.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[13px] font-medium text-text">Rubric criteria this task serves</legend>
            <div className="flex flex-wrap gap-2">
              {criteria.map((c) => {
                const on = criterionIds.includes(c.id);
                return (
                  <label key={c.id} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[15px] font-medium ${on ? "border-ok bg-ok-bg text-ok-text" : "border-border-strong text-foreground"}`}>
                    <input type="checkbox" checked={on} onChange={() => setCriterionIds(on ? criterionIds.filter((x) => x !== c.id) : [...criterionIds, c.id])} className="accent-[var(--ok)]" />
                    {c.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[13px] font-medium text-text">Subtasks</legend>
          {subtasks.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" aria-label={`Subtask ${i + 1} done`} checked={s.done} onChange={(e) => setSubtasks(subtasks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} className="size-5 shrink-0 accent-[var(--ok)]" />
              <input aria-label={`Subtask ${i + 1}`} value={s.text} maxLength={120} onChange={(e) => setSubtasks(subtasks.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} className={field} />
              <RemoveButton label={`Remove subtask ${i + 1}`} onClick={() => setSubtasks(subtasks.filter((_, j) => j !== i))} />
            </div>
          ))}
          <div><Button variant="dashed" disabled={subtasks.length >= 10} onClick={() => setSubtasks([...subtasks, { text: "", done: false }])}>+ Add subtask</Button></div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {!isNew && (
            <Button variant="ghost" className={confirmDelete ? "text-bad-text" : ""} onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}>
              {confirmDelete ? "Yes, delete this task" : "Delete task"}
            </Button>
          )}
          <span className="mr-auto" />
          <Button variant="secondary" onClick={() => ref.current?.close()}>Cancel</Button>
          <Button type="submit">Save task</Button>
        </div>
      </form>
    </dialog>
  );
}
