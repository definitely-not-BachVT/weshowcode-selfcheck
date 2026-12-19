"use client";

import { useEffect, useRef, useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { lbl, RemoveButton } from "@/components/organizer/controls";
import { useLang, useT } from "@/lib/i18n";
import { columnName, fromLocalInput, initials, PRIORITY_LABEL, PRIORITY_VI, stamp, toLocalInput } from "@/lib/workspaceView";
import { MAX_COMMENT, MAX_COMMENTS, MAX_DESCRIPTION, PRIORITIES, type Activity, type Column, type Comment, type Member, type Priority, type Status, type Task } from "@/lib/workspace";

const field = `w-full ${inputBase}`;
const pill = "min-h-11 cursor-pointer rounded-full border border-border-strong bg-field px-4 text-[15px] font-semibold text-foreground";

// A card, Trello style: status on top, big title, details on the left, comments on the right. A native <dialog> traps focus,
// closes on Esc and returns focus to the card. Comments save as soon as they are posted; the rest saves with "Save card".
export default function TaskDialog({
  task, columns, members, criteria, me, onSave, onDelete, onClose, onComments,
}: { task: Task; columns: Column[]; members: Member[]; criteria: { id: string; name: string }[]; me: string; onSave: (t: Task) => void; onDelete: () => void; onClose: () => void; onComments: (c: Comment[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tr = useT(), vi = useLang() === "vi";
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [status, setStatus] = useState<Status>(task.status);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [due, setDue] = useState(toLocalInput(task.due));
  const [assigneeId, setAssigneeId] = useState(task.assigneeId ?? "");
  const [criterionIds, setCriterionIds] = useState(task.criterionIds);
  const [subtasks, setSubtasks] = useState(task.subtasks);
  const [comments, setComments] = useState<Comment[]>(task.comments ?? []);
  const [text, setText] = useState("");
  const [by, setBy] = useState(me);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? "?";
  const colName = (id?: string) => { const c = columns.find((x) => x.id === id); return c ? columnName(c, vi) : tr("a deleted list", "một cột đã xóa"); };
  const who = (id?: string) => (id ? nameOf(id) : tr("Someone", "Ai đó"));
  const describe = (a: Activity) => {
    const p = a.kind === "priority" ? [PRIORITY_LABEL, PRIORITY_VI] : null;
    switch (a.kind) {
      case "created": return tr("created this card", "đã tạo thẻ này");
      case "moved": return tr(`moved this card from ${colName(a.from)} to ${colName(a.to)}`, `đã chuyển thẻ từ ${colName(a.from)} sang ${colName(a.to)}`);
      case "priority": return tr(`changed the priority from ${p![0][a.from as Priority] ?? "?"} to ${p![0][a.to as Priority] ?? "?"}`, `đã đổi ưu tiên từ ${PRIORITY_VI[a.from as Priority] ?? "?"} sang ${PRIORITY_VI[a.to as Priority] ?? "?"}`);
      case "assignee": return a.to ? tr(`assigned this card to ${nameOf(a.to)}`, `đã giao thẻ cho ${nameOf(a.to)}`) : tr("removed the assignee", "đã bỏ người nhận");
      case "due": return a.to ? tr(`set the due date to ${stamp(a.to, false)}`, `đã đặt hạn là ${stamp(a.to, true)}`) : tr("removed the due date", "đã bỏ hạn");
    }
  };
  // Comments and history in one list, newest first.
  const feed = [...comments.map((c) => ({ at: c.at, c })), ...(task.activity ?? []).map((a) => ({ at: a.at, a }))].sort((x, y) => y.at.localeCompare(x.at));

  useEffect(() => { ref.current?.showModal(); }, []);

  function save() {
    const name = title.trim();
    if (!name) return setError(tr("Give the card a title.", "Hãy đặt tên cho thẻ."));
    onSave({ ...task, title: name, description: description.trim() || undefined, status, priority, due: fromLocalInput(due), assigneeId: assigneeId || undefined, criterionIds, subtasks: subtasks.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() })), comments: comments.length ? comments : undefined });
  }
  function setAndSaveComments(next: Comment[]) { setComments(next); onComments(next); }
  const [fresh, setFresh] = useState("");
  function post() {
    const body = text.trim();
    if (!body || !by || comments.length >= MAX_COMMENTS) return;
    const id = crypto.randomUUID();
    setFresh(id);
    setAndSaveComments([...comments, { id, by, text: body, at: new Date().toISOString() }]);
    setText("");
  }
  const done = subtasks.filter((s) => s.done).length;

  return (
    <dialog
      ref={ref} onClose={() => setTimeout(onClose, 160)} aria-labelledby="task-dialog-title"
      className="dlg m-auto max-h-[90vh] w-[min(880px,calc(100vw-32px))] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-3">
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label={tr("Status", "Trạng thái")} className={pill}>
          {columns.map((c) => <option key={c.id} value={c.id}>{columnName(c, vi)}</option>)}
        </select>
        <button type="button" onClick={() => ref.current?.close()} aria-label={tr("Close", "Đóng")} className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-inset hover:text-foreground">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="grid md:grid-cols-[minmax(0,1fr)_300px]">
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-1">
            <h2 id="task-dialog-title" className="sr-only">{tr("Card", "Thẻ")}</h2>
            <input
              autoFocus value={title} maxLength={120} aria-label={tr("Title", "Tiêu đề")} onChange={(e) => { setTitle(e.target.value); setError(""); }}
              aria-invalid={!!error} aria-describedby={error ? "task-title-error" : undefined}
              className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-2xl font-bold hover:border-border focus:border-border-strong"
            />
            {error && <span id="task-title-error" role="alert" className="px-2 text-[13px] font-medium text-bad-text">{error}</span>}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className={lbl}>
              {tr("Priority", "Độ ưu tiên")}
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={field}>{PRIORITIES.map((p) => <option key={p} value={p}>{tr(PRIORITY_LABEL[p], PRIORITY_VI[p])}</option>)}</select>
            </label>
            <label className={lbl}>
              {tr("Due", "Hạn chót")}
              <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
            </label>
            <label className={lbl}>
              {tr("Assigned to", "Giao cho")}
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className={field}>
                <option value="">{tr("Nobody yet", "Chưa giao")}</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
          </div>

          <label className={lbl}>
            {tr("Description", "Mô tả")}
            <textarea value={description} maxLength={MAX_DESCRIPTION} rows={4} onChange={(e) => setDescription(e.target.value)} aria-describedby="task-desc-count" placeholder={tr("Add a more detailed description. What does done look like? Links, notes, constraints.", "Thêm mô tả chi tiết. Thế nào là xong? Liên kết, ghi chú, ràng buộc.")} className={`${field} resize-y`} />
            <span id="task-desc-count" className="text-[13px] text-muted">{description.length}/{MAX_DESCRIPTION}</span>
          </label>

          {criteria.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[13px] font-medium text-text">{tr("Rubric criteria this card serves", "Tiêu chí rubric mà thẻ này phục vụ")}</legend>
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
            <legend className="mb-1 text-[13px] font-medium text-text">{tr("Subtasks", "Việc nhỏ")}{subtasks.length > 0 && ` · ${done}/${subtasks.length}`}</legend>
            {subtasks.length > 0 && <div aria-hidden className="h-1.5 rounded-full bg-inset"><div className="h-full origin-left rounded-full bg-ok transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none" style={{ transform: `scaleX(${done / subtasks.length})` }} /></div>}
            {subtasks.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="checkbox" aria-label={tr(`Subtask ${i + 1} done`, `Việc nhỏ ${i + 1} đã xong`)} checked={s.done} onChange={(e) => setSubtasks(subtasks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} className="size-5 shrink-0 accent-[var(--ok)]" />
                <input aria-label={tr(`Subtask ${i + 1}`, `Việc nhỏ ${i + 1}`)} value={s.text} maxLength={120} onChange={(e) => setSubtasks(subtasks.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} className={field} />
                <RemoveButton label={tr(`Remove subtask ${i + 1}`, `Xóa việc nhỏ ${i + 1}`)} onClick={() => setSubtasks(subtasks.filter((_, j) => j !== i))} />
              </div>
            ))}
            <div><Button variant="dashed" disabled={subtasks.length >= 10} onClick={() => setSubtasks([...subtasks, { text: "", done: false }])}>{tr("+ Add subtask", "+ Thêm việc nhỏ")}</Button></div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button variant="ghost" className={confirmDelete ? "text-bad-text" : ""} onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}>
              {confirmDelete ? tr("Yes, delete this card", "Có, xóa thẻ này") : tr("Delete card", "Xóa thẻ")}
            </Button>
            <span className="mr-auto" />
            <Button variant="secondary" onClick={() => ref.current?.close()}>{tr("Cancel", "Hủy")}</Button>
            <Button type="submit">{tr("Save card", "Lưu thẻ")}</Button>
          </div>
        </form>

        <aside aria-label={tr("Comments and activity", "Bình luận và hoạt động")} className="flex flex-col gap-3 border-t border-border bg-inset p-6 md:border-l md:border-t-0">
          <h3 className="text-[15px] font-semibold">{tr("Comments and activity", "Bình luận và hoạt động")}{comments.length > 0 && ` · ${comments.length}`}</h3>
          <label className={lbl}>
            {tr("Comment as", "Bình luận với tư cách")}
            <select value={by} onChange={(e) => setBy(e.target.value)} className={field}>
              <option value="">{tr("Choose your name", "Chọn tên của bạn")}</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label className={lbl}>
            <span className="sr-only">{tr("Write a comment", "Viết bình luận")}</span>
            <textarea value={text} rows={3} maxLength={MAX_COMMENT} onChange={(e) => setText(e.target.value)} placeholder={tr("Write a comment…", "Viết bình luận…")} className={`${field} resize-y`} />
          </label>
          <div className="flex items-center gap-2">
            <Button onClick={post} disabled={!text.trim() || !by || comments.length >= MAX_COMMENTS}>{tr("Comment", "Bình luận")}</Button>
            {comments.length >= MAX_COMMENTS && <span className="text-[13px] font-medium text-muted">{tr("Comment limit reached", "Đã đạt giới hạn bình luận")}</span>}
          </div>
          <ul className="flex flex-col gap-3">
            {feed.map((e) => "a" in e ? (
              <li key={e.a.id} className="flex gap-2 text-[13px] font-medium text-muted">
                <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-text">{e.a.by ? initials(nameOf(e.a.by)) : "·"}</span>
                <p className="min-w-0 flex-1 break-words"><span className="font-semibold text-foreground">{who(e.a.by)}</span> {describe(e.a)} · {stamp(e.a.at, vi)}</p>
              </li>
            ) : (
              <li key={e.c.id} className={`flex gap-2 ${e.c.id === fresh ? "enter" : ""}`}>
                <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-text">{initials(nameOf(e.c.by))}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-muted"><span className="font-semibold text-foreground">{nameOf(e.c.by)}</span> · {stamp(e.c.at, vi)}</p>
                  <p className="whitespace-pre-line break-words text-[15px] leading-5 text-text">{e.c.text}</p>
                </div>
                <RemoveButton label={tr("Delete this comment", "Xóa bình luận này")} onClick={() => setAndSaveComments(comments.filter((x) => x.id !== e.c.id))} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </dialog>
  );
}
