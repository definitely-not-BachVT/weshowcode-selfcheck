import type { Priority, Status, Task } from "./workspace";

export const STATUS_LABEL: Record<Status, string> = { todo: "To Do", doing: "In Progress", review: "Review", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" };
const RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

// Highest priority first, then the earliest due date; tasks with no due date go last. Ties keep their order.
export function sortTasks(tasks: Task[]): Task[] {
  const when = (t: Task) => (t.due ? Date.parse(t.due) : Infinity);
  return [...tasks].sort((a, b) => RANK[a.priority] - RANK[b.priority] || (when(a) === when(b) ? 0 : when(a) < when(b) ? -1 : 1));
}

export type DueState = "overdue" | "soon" | "later";
const HOUR = 3_600_000, DAY = 24 * HOUR;
// "soon" means within 24 hours. A finished task is never highlighted.
export function dueState(t: Task, now: number): DueState | null {
  if (!t.due || t.status === "done") return null;
  const left = Date.parse(t.due) - now;
  return left < 0 ? "overdue" : left < DAY ? "soon" : "later";
}

const rel = (ms: number) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 60 ? `${m}m` : m < 48 * 60 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Ho_Chi_Minh" });
// Short text for a card: "Overdue 3h", "Due in 5h", or "Due 19 Dec".
export function dueLabel(t: Task, now: number): string {
  if (!t.due) return "";
  const left = Date.parse(t.due) - now;
  if (t.status !== "done" && left < 0) return `Overdue ${rel(-left)}`;
  return left < 48 * HOUR && t.status !== "done" ? `Due in ${rel(left)}` : `Due ${dateFmt.format(new Date(t.due))}`;
}

// <input type="datetime-local"> works in the browser's local time.
const pad = (n: number) => String(n).padStart(2, "0");
export function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromLocalInput = (v: string): string | undefined => (v ? new Date(v).toISOString() : undefined);
