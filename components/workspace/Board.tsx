"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Toggle } from "@/components/ui";
import { useLocal, setLocal } from "@/lib/useLocal";
import { useNow } from "@/lib/useNow";
import { useLang, useT } from "@/lib/i18n";
import { rememberBoard } from "@/lib/myBoards";
import { columnName, countdown, shortDate, sortTasks } from "@/lib/workspaceView";
import { changes, doneIds, logged, MAX_COLUMNS, MAX_TASKS, moveTask, removeColumn, shiftColumn, type Column, type Links, type Status, type Task, type Workspace, type WorkspaceBody } from "@/lib/workspace";
import AddCard from "./AddCard";
import AddColumn from "./AddColumn";
import ColumnDialog from "./ColumnDialog";
import AiPlanPanel from "./AiPlanPanel";
import SubmissionHub from "./SubmissionHub";
import TaskCard from "./TaskCard";
import TaskDialog from "./TaskDialog";
import TeamLoad from "./TeamLoad";

type Criterion = { id: string; name: string };
// end is an ISO time, or null when the organizer's date could not be read.
export type Milestone = { id: string; name: string; end: string | null };
type SaveState = "saved" | "saving" | "error";
const body = (w: Workspace): WorkspaceBody => ({ teamName: w.teamName, members: w.members, columns: w.columns, tasks: w.tasks, links: w.links });

export default function Board({ initial, roundName, roundId, competitionId, milestones, criteria, aiPlan }: { initial: Workspace; roundName: string; roundId: string; competitionId: string; milestones: Milestone[]; criteria: Criterion[]; aiPlan: boolean }) {
  const [ws, setWs] = useState(initial);
  const [editing, setEditing] = useState<Task | null>(null);
  const [colEdit, setColEdit] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const focusId = useRef<string | null>(null);
  const [freshId, setFreshId] = useState("");
  // Where every card was just before an edit, so cards can glide to their new place (FLIP).
  const rects = useRef<Map<string, DOMRect>>(new Map());
  const snap = () => document.querySelectorAll<HTMLElement>("[id^=card-]").forEach((el) => rects.current.set(el.id, el.getBoundingClientRect()));
  useLayoutEffect(() => {
    if (!rects.current.size) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rects.current.forEach((was, id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const r = el.getBoundingClientRect(), dx = was.left - r.left, dy = was.top - r.top;
      if (!dx && !dy) return;
      el.animate(calm ? [{ opacity: 0.6 }, { opacity: 1 }] : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: calm ? 150 : 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    });
    rects.current.clear();
  });
  const [onlyHigh, setOnlyHigh] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  // Where a dragged card would land: in this column, before this card (null: at the end).
  const [over, setOver] = useState<{ status: Status; beforeId: string | null } | null>(null);
  const [byPriority, setByPriority] = useState(false);
  const [save, setSave] = useState<SaveState>("saved");
  const [notice, setNotice] = useState("");
  const now = useNow();
  const t = useT(), vi = useLang() === "vi";

  // Opening a board by its link adds it to "My boards" on this device.
  const { id: boardId, competitionId: boardComp, roundId: boardRound, teamName } = ws;
  useEffect(() => { rememberBoard({ id: boardId, competitionId: boardComp, roundId: boardRound, teamName }); }, [boardId, boardComp, boardRound, teamName]);

  // "Who am I" stays on this device, so My Tasks works without accounts.
  const meKey = `workspace-me/${ws.id}`;
  const stored = useLocal(meKey);
  const me = ws.members.some((m) => m.id === stored) ? stored! : "";

  // Saves go one at a time: each PUT carries the version the last one returned, and the newest edit always wins locally.
  const latest = useRef(ws);
  const busy = useRef(false);
  async function flush() {
    if (busy.current) return;
    busy.current = true;
    try {
      let sent: Workspace;
      do {
        sent = latest.current;
        const res = await fetch(`/api/workspaces/${ws.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body(sent), version: sent.version }) });
        if (res.status === 409) {
          const data = await res.json();
          latest.current = data.workspace;
          setWs(data.workspace);
          setNotice(t("A teammate changed the board at the same time, so your last change was not saved. The latest board is shown.", "Một bạn trong nhóm vừa sửa bảng cùng lúc nên thay đổi cuối của bạn chưa được lưu. Bảng mới nhất đang được hiển thị."));
          setSave("saved");
          return;
        }
        if (!res.ok) { setSave("error"); setNotice((await res.json().catch(() => null))?.error ?? t("Could not save.", "Không thể lưu.")); return; }
        const saved: Workspace = await res.json();
        // Only the version moves forward; edits made while this save was in flight stay as they are.
        latest.current = { ...latest.current, version: saved.version };
        setWs((w) => ({ ...w, version: saved.version }));
      } while (latest.current.tasks !== sent.tasks || latest.current.links !== sent.links || latest.current.columns !== sent.columns);
      setSave("saved"); setNotice("");
    } catch { setSave("error"); setNotice(t("Could not reach the server. Your last change is not saved.", "Không kết nối được máy chủ. Thay đổi cuối của bạn chưa được lưu.")); }
    finally { busy.current = false; }
  }
  function commit(patch: { tasks?: Task[]; links?: Links; columns?: Column[] }) {
    latest.current = { ...latest.current, ...patch };
    setWs(latest.current);
    setSave("saving"); setNotice("");
    void flush();
  }
  // Every edit of a card leaves a history entry (who, what), computed here so no caller can forget it.
  // columns, when given, are saved together with the cards (a deleted column and its moved cards must reach the server in one save).
  function change(tasks: Task[], columns?: Column[]) {
    snap();
    const before = new Map(latest.current.tasks.map((x) => [x.id, x]));
    const by = me || undefined;
    commit({ ...(columns && { columns }), tasks: tasks.map((x) => {
      const old = before.get(x.id);
      if (!old) return logged(x, { kind: "created", by });
      return changes(old, x).reduce<Task>((acc, c) => logged(acc, { ...c, by }), { ...x, activity: old.activity });
    }) });
  }
  const upsert = (t: Task) => change(ws.tasks.some((x) => x.id === t.id) ? ws.tasks.map((x) => (x.id === t.id ? t : x)) : [...ws.tasks, t]);
  const setPriority = (t: Task, priority: Task["priority"]) => change(ws.tasks.map((x) => (x.id === t.id ? { ...x, priority } : x)));
  // The card id travels in the drag; anything else dropped here (a file, text from another page) matches no task and is ignored.
  function drop(s: Status, id: string) {
    const next = moveTask(ws.tasks, id, s, over?.status === s ? over.beforeId : null);
    if (next !== ws.tasks) change(next);
    setOver(null); setDragId(null);
  }
  // Shift + arrows on a focused card: left/right to the next column, up/down within its column.
  function keyMove(task: Task, key: string) {
    const cols = ws.columns, ci = cols.findIndex((c) => c.id === task.status);
    let next = ws.tasks;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const target = cols[ci + (key === "ArrowLeft" ? -1 : 1)];
      if (target) next = moveTask(ws.tasks, task.id, target.id, null);
    } else if (!byPriority) {
      const list = ws.tasks.filter((x) => x.status === task.status), i = list.findIndex((x) => x.id === task.id);
      if (key === "ArrowUp" && i > 0) next = moveTask(ws.tasks, task.id, task.status, list[i - 1].id);
      if (key === "ArrowDown" && i < list.length - 1) next = moveTask(ws.tasks, task.id, task.status, list[i + 2]?.id ?? null);
    }
    if (next === ws.tasks) return;
    const to = next.find((x) => x.id === task.id)!.status, col = cols.find((c) => c.id === to)!;
    const pos = next.filter((x) => x.status === to).findIndex((x) => x.id === task.id) + 1;
    setLive(vi ? `Đã chuyển đến ${columnName(col, true)}, vị trí ${pos}` : `Moved to ${columnName(col, false)}, position ${pos}`);
    focusId.current = task.id;
    change(next);
  }
  useEffect(() => {
    if (focusId.current) { document.getElementById(`card-${focusId.current}`)?.querySelector<HTMLElement>("button")?.focus(); focusId.current = null; }
  });
  const addColumn = (name: string) => commit({ columns: [...ws.columns, { id: `c-${crypto.randomUUID().slice(0, 8)}`, name }] });
  const addCard = (status: Status, title: string) => { const id = crypto.randomUUID(); setFreshId(id); setTimeout(() => setFreshId(""), 600); change([...ws.tasks, { id, title, status, priority: "medium", criterionIds: [], subtasks: [] }]); };

  const nameOf = (id?: string) => ws.members.find((m) => m.id === id)?.name;
  const roundEnd = milestones.find((m) => m.id === roundId)?.end;
  const deadline = roundEnd ? Date.parse(roundEnd) : null;
  const left = deadline && now ? countdown(deadline - now, vi) : null;
  const done = doneIds(ws.columns);
  const critName = (id: string) => criteria.find((c) => c.id === id)?.name ?? id;
  const visible = (t: Task) => (!onlyHigh || t.priority === "urgent" || t.priority === "high") && (!onlyMine || (!!me && t.assigneeId === me));
  const filtered = onlyHigh || onlyMine;

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/competitions/${competitionId}`} className="inline-flex min-h-11 items-center text-[15px] font-medium text-link hover:underline">{t("← Back to the competition", "← Về trang cuộc thi")}</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-muted">{roundName}</p>
          <h1 className="font-display text-[32px] font-bold leading-10 tracking-[-0.03em]">{ws.teamName}</h1>
        </div>
        {deadline && (
          <p className="text-[15px] font-semibold">
            {left ? <>{left} <span className="font-medium text-muted">{t("until this round closes", "đến khi vòng này đóng")}</span></> : <span className="text-bad-text">{t("This round has closed", "Vòng này đã đóng")}</span>}
          </p>
        )}
        <p role="status" className={`text-[13px] font-medium ${save === "error" ? "text-bad-text" : "text-muted"}`}>
          {save === "saving" ? t("Saving…", "Đang lưu…") : save === "error" ? t("Not saved", "Chưa lưu") : t("All changes saved", "Đã lưu mọi thay đổi")}
        </p>
      </div>

      {notice && <p role="alert" className="rounded-xl border border-border bg-warn-bg px-4 py-3 text-[15px] font-medium text-warn-text">{notice}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <Toggle pressed={onlyHigh} onClick={() => setOnlyHigh(!onlyHigh)}>{t("Only High/Urgent", "Chỉ Cao/Khẩn cấp")}</Toggle>
        <Toggle pressed={onlyMine} onClick={() => setOnlyMine(!onlyMine)}>{t("My Tasks", "Việc của tôi")}</Toggle>
        <Toggle pressed={byPriority} onClick={() => setByPriority(!byPriority)}>{t("Sort by priority", "Sắp theo ưu tiên")}</Toggle>
        <label className="ml-auto flex items-center gap-2 text-[13px] font-medium text-text">
          {t("I am", "Tôi là")}
          <select value={me} onChange={(e) => setLocal(meKey, e.target.value)} className="min-h-11 rounded-full border border-border-strong bg-field px-4 text-[15px] text-foreground">
            <option value="">{t("Choose your name", "Chọn tên của bạn")}</option>
            {ws.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>
      <p className="text-[13px] font-medium text-muted">{t("Drag a card to move it, or focus its title and press Shift + arrow keys. On a touch screen, open the card and change its Status.", "Kéo thẻ để chuyển, hoặc chọn tiêu đề thẻ rồi nhấn Shift + phím mũi tên. Trên màn hình cảm ứng, hãy mở thẻ rồi đổi mục Trạng thái.")}</p>
      <p role="status" className="sr-only">{live}</p>
      {onlyMine && !me && <p className="text-[13px] font-medium text-text">{t("Choose your name above to see your tasks.", "Hãy chọn tên của bạn ở trên để xem việc của bạn.")}</p>}

      <div className="relative -mx-6 flex snap-x items-start gap-4 overflow-x-auto px-6 pb-4">
        {ws.columns.map((col) => {
          const s = col.id;
          const all = ws.tasks.filter((t) => t.status === s);
          const visibleTasks = all.filter(visible);
          const shown = byPriority ? sortTasks(visibleTasks) : visibleTasks;
          const here = over?.status === s && dragId !== null;
          const line = <li aria-hidden className="h-0.5 rounded-full bg-ok" />;
          return (
            <section
              key={s} aria-labelledby={`col-${s}`}
              onDragOver={(e) => { if (dragId) { e.preventDefault(); setOver({ status: s, beforeId: null }); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
              onDrop={(e) => { e.preventDefault(); drop(s, e.dataTransfer.getData("text/plain")); }}
              className={`flex w-[284px] shrink-0 snap-start flex-col gap-2 rounded-2xl border bg-inset p-2 xl:min-w-0 xl:flex-1 ${here ? "border-ok" : "border-border"}`}
            >
              <div className="flex items-center justify-between px-2 pt-1">
                <h2 id={`col-${s}`} className="min-w-0 flex-1 text-[15px] font-semibold">
                  <button
                    type="button" aria-haspopup="dialog" title={t("List settings. Shift + ← → moves the list.", "Cài đặt cột. Shift + ← → để dời cột.")} onClick={() => setColEdit(s)}
                    onKeyDown={(e) => {
                      if (e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                        e.preventDefault();
                        const cols = shiftColumn(ws.columns, s, e.key === "ArrowLeft" ? -1 : 1);
                        if (cols !== ws.columns) { commit({ columns: cols }); setLive(vi ? `Đã dời cột ${columnName(col, true)} đến vị trí ${cols.findIndex((c) => c.id === s) + 1}` : `Moved list ${columnName(col, false)} to position ${cols.findIndex((c) => c.id === s) + 1}`); }
                      }
                    }}
                    className="min-h-9 w-full truncate rounded-lg px-2 text-left hover:bg-surface [@media(pointer:coarse)]:min-h-11"
                  >{columnName(col, vi)}{col.done ? " ✓" : ""}</button>
                </h2>
                <span className="shrink-0 pl-2 text-[13px] font-medium text-muted">{filtered ? `${shown.length} ${t("of", "trên")} ${all.length}` : all.length}</span>
              </div>
              <ul className="flex flex-col gap-2">
                {shown.map((task, i) => (
                  <Fragment key={task.id}>
                    {here && over.beforeId === task.id && line}
                    <TaskCard
                      task={task} now={now} done={done} fresh={task.id === freshId} onKeyMove={(k) => keyMove(task, k)} assignee={nameOf(task.assigneeId)} criteria={task.criterionIds.map(critName)}
                      onOpen={() => setEditing(task)} onPriority={(p) => setPriority(task, p)}
                      onDragStart={() => setDragId(task.id)} onDragEnd={() => { setDragId(null); setOver(null); }}
                      onDragOverCard={(e) => {
                        if (!dragId) return;
                        e.preventDefault(); e.stopPropagation();
                        const r = e.currentTarget.getBoundingClientRect();
                        setOver({ status: s, beforeId: e.clientY < r.top + r.height / 2 ? task.id : (shown[i + 1]?.id ?? null) });
                      }}
                    />
                  </Fragment>
                ))}
                {here && over.beforeId === null && line}
              </ul>
              {shown.length === 0 && !here && <p className="px-2 text-[13px] font-medium text-muted">{all.length ? t("No tasks match the filters.", "Không có việc nào khớp bộ lọc.") : t("Nothing here yet.", "Chưa có gì ở đây.")}</p>}
              <AddCard onAdd={(title) => addCard(s, title)} disabled={ws.tasks.length >= MAX_TASKS} />
            </section>
          );
        })}
        <AddColumn onAdd={addColumn} disabled={ws.columns.length >= MAX_COLUMNS} />
      </div>

      {aiPlan && <AiPlanPanel id={ws.id} deadline={deadline} now={now} criteria={criteria} onAdd={(added) => change([...ws.tasks, ...added])} />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <TeamLoad ws={ws} tasks={ws.tasks} now={now} done={done} />
        <SubmissionHub links={ws.links} onSave={(links) => commit({ links })} selfCheckHref={criteria.length ? `/competitions/${competitionId}` : undefined} />
        <section aria-labelledby="ms-h" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
          <h2 id="ms-h" className="text-[15px] font-semibold">{t("Milestones", "Các mốc")}</h2>
          <ol className="flex flex-col gap-2">
            {milestones.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 text-[15px] font-medium">
                <span className={m.id === roundId ? "text-foreground" : "text-text"}>{m.name}</span>
                <span className="text-[13px] text-muted">{m.end && now ? (Date.parse(m.end) < now ? t("Closed", "Đã đóng") : shortDate(new Date(m.end), vi)) : ""}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {colEdit && ws.columns.some((c) => c.id === colEdit) && (
        <ColumnDialog
          key={colEdit} column={ws.columns.find((c) => c.id === colEdit)!} index={ws.columns.findIndex((c) => c.id === colEdit)} columns={ws.columns} cardCount={ws.tasks.filter((x) => x.status === colEdit).length}
          onSave={(name, isDone) => { commit({ columns: ws.columns.map((c) => (c.id === colEdit ? { ...c, name: name || undefined, done: isDone || undefined } : c)) }); setColEdit(null); }}
          onShift={(dir) => commit({ columns: shiftColumn(ws.columns, colEdit, dir) })}
          onDelete={(moveTo) => { const r = removeColumn(ws.columns, ws.tasks, colEdit, moveTo); if (r) change(r.tasks, r.columns);  setColEdit(null); }}
          onClose={() => setColEdit((cur) => (cur === colEdit ? null : cur))}
        />
      )}

      {editing && (
        <TaskDialog
          key={editing.id} task={editing} columns={ws.columns} members={ws.members} criteria={criteria} me={me}
          onSave={(t) => { upsert(t); setEditing(null); }}
          onComments={(comments) => change(ws.tasks.map((x) => (x.id === editing.id ? { ...x, comments: comments.length ? comments : undefined } : x)))}
          onDelete={() => { change(ws.tasks.filter((x) => x.id !== editing.id)); setEditing(null); }}
          onClose={() => setEditing((cur) => (cur?.id === editing.id ? null : cur))}
        />
      )}
    </div>
  );
}
