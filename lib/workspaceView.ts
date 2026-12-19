import { DEFAULT_DONE, type Column, type Priority, type Task } from "./workspace";

export const STATUS_LABEL: Record<string, string> = { todo: "To Do", doing: "In Progress", review: "Review", done: "Done" };
// A column shows the name its team gave it, or the translated default label.
export const columnName = (c: Column, vi: boolean) => c.name ?? (vi ? STATUS_VI[c.id] : STATUS_LABEL[c.id]) ?? c.id;
export const PRIORITY_LABEL: Record<Priority, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" };
export const STATUS_VI: Record<string, string> = { todo: "Cần làm", doing: "Đang làm", review: "Chờ duyệt", done: "Hoàn thành" };
export const PRIORITY_VI: Record<Priority, string> = { urgent: "Khẩn cấp", high: "Cao", medium: "Trung bình", low: "Thấp" };
const RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

// Highest priority first, then the earliest due date; tasks with no due date go last. Ties keep their order.
export function sortTasks(tasks: Task[]): Task[] {
  const when = (t: Task) => (t.due ? Date.parse(t.due) : Infinity);
  return [...tasks].sort((a, b) => RANK[a.priority] - RANK[b.priority] || (when(a) === when(b) ? 0 : when(a) < when(b) ? -1 : 1));
}

export type DueState = "overdue" | "soon" | "later";
const HOUR = 3_600_000, DAY = 24 * HOUR;
// "soon" means within 24 hours. A finished task is never highlighted.
export function dueState(t: Task, now: number, done: ReadonlySet<string> = DEFAULT_DONE): DueState | null {
  if (!t.due || done.has(t.status)) return null;
  const left = Date.parse(t.due) - now;
  return left < 0 ? "overdue" : left < DAY ? "soon" : "later";
}

// Units: "5h" in English, "5 giờ" in Vietnamese.
const unit = (n: number, u: "d" | "h" | "m", vi: boolean) => `${n}${vi ? { d: " ngày", h: " giờ", m: " phút" }[u] : u}`;
const rel = (ms: number, vi: boolean) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 60 ? unit(m, "m", vi) : m < 48 * 60 ? unit(Math.round(m / 60), "h", vi) : unit(Math.round(m / 1440), "d", vi);
};
export const shortDate = (d: Date, vi = false) => new Intl.DateTimeFormat(vi ? "vi-VN" : "en-GB", { day: "numeric", month: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(d);
// Short text for a card: "Overdue 3h", "Due in 5h", or "Due 19 Dec" (vi: "Quá hạn 3h", "Hạn sau 5h", "Hạn 19 thg 12").
export function dueLabel(t: Task, now: number, vi = false, done: ReadonlySet<string> = DEFAULT_DONE): string {
  if (!t.due) return "";
  const left = Date.parse(t.due) - now;
  if (!done.has(t.status) && left < 0) return `${vi ? "Quá hạn" : "Overdue"} ${rel(-left, vi)}`;
  return left < 48 * HOUR && !done.has(t.status) ? `${vi ? "Hạn sau" : "Due in"} ${rel(left, vi)}` : `${vi ? "Hạn" : "Due"} ${shortDate(new Date(t.due), vi)}`;
}

// "19 Dec, 14:05" for comments, in Vietnam time.
export const stamp = (iso: string, vi = false) => new Intl.DateTimeFormat(vi ? "vi-VN" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
export const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase() ?? "").join("");

// <input type="datetime-local"> works in the browser's local time.
const pad = (n: number) => String(n).padStart(2, "0");
export function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromLocalInput = (v: string): string | undefined => (v ? new Date(v).toISOString() : undefined);

// "3d 4h left", "5h 20m left", "12m left"; null once the time has passed.
export function countdown(ms: number, vi = false): string | null {
  if (ms <= 0) return null;
  const m = Math.floor(ms / 60_000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), left = vi ? "còn lại" : "left";
  return d ? `${unit(d, "d", vi)} ${unit(h, "h", vi)} ${left}` : h ? `${unit(h, "h", vi)} ${unit(m % 60, "m", vi)} ${left}` : `${unit(Math.max(1, m), "m", vi)} ${left}`;
}

// Open work per member (done tasks do not count) and how much of it is overdue. Unassigned work is listed apart.
export type Load = { id: string; name: string; open: number; overdue: number };
export function teamLoad(members: { id: string; name: string }[], tasks: Task[], now: number, done: ReadonlySet<string> = DEFAULT_DONE): { members: Load[]; unassigned: number } {
  const open = tasks.filter((t) => !done.has(t.status));
  const late = (t: Task) => dueState(t, now, done) === "overdue";
  return {
    members: members.map((m) => { const mine = open.filter((t) => t.assigneeId === m.id); return { id: m.id, name: m.name, open: mine.length, overdue: mine.filter(late).length }; }),
    unassigned: open.filter((t) => !t.assigneeId || !members.some((m) => m.id === t.assigneeId)).length,
  };
}
