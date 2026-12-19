import type { BoardTemplateTask, Competition, Round } from "./contests";

export const STATUSES = ["todo", "doing", "review", "done"] as const;
export const PRIORITIES = ["urgent", "high", "medium", "low"] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Subtask = { text: string; done: boolean };
// A comment on a card. There are no accounts, so "by" is a member of the team, chosen by whoever writes it.
export type Comment = { id: string; by: string; text: string; at: string };
// due is an ISO date-time (UTC). criterionIds point at the round's rubric, so the board shows where effort goes.
export type Task = { id: string; title: string; description?: string; status: Status; priority: Priority; due?: string; criterionIds: string[]; assigneeId?: string; subtasks: Subtask[]; comments?: Comment[] };
export type Member = { id: string; name: string };
export type Links = { github: string; figma: string; slides: string; video: string; memo: string };
export const LINK_KEYS = ["github", "figma", "slides", "video", "memo"] as const;
export type Workspace = { id: string; competitionId: string; roundId: string; teamName: string; members: Member[]; tasks: Task[]; links: Links; version: number };
// What a team edits. The server owns id, competitionId, roundId and version.
export type WorkspaceBody = Pick<Workspace, "teamName" | "members" | "tasks" | "links">;
// A starter task, from the organizer's template or Hustly's defaults. dueDaysBefore counts back from the round's end.
export type TemplateTask = BoardTemplateTask;

// ---- Dates. Round dates are text such as "19/12/2026 23:59" or "10/12/2026", in Vietnam time (UTC+7).
const DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?$/;
export function parseRoundDate(s: string, endOfDay = false): Date | null {
  const m = DATE_RE.exec(s.trim());
  if (!m) return null;
  const [, d, mo, y, h, mi] = m.map(Number);
  const hasTime = m[4] !== undefined;
  const ms = Date.UTC(y, mo - 1, d, (hasTime ? h : endOfDay ? 23 : 0) - 7, hasTime ? mi : endOfDay ? 59 : 0, endOfDay && !hasTime ? 59 : 0);
  return Number.isNaN(ms) ? null : new Date(ms);
}
// Put a card in a column: before the card "beforeId" or, without one, at the end of that column. The array order is the board order.
export function moveTask(tasks: Task[], id: string, status: Status, beforeId: string | null): Task[] {
  const card = tasks.find((t) => t.id === id);
  if (!card || beforeId === id) return tasks;
  const rest = tasks.filter((t) => t.id !== id);
  let at = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
  if (at < 0) {
    let last = -1;
    rest.forEach((t, i) => { if (t.status === status) last = i; });
    at = last < 0 ? rest.length : last + 1; // after the column's last card, or at the end when it is empty
  }
  const next = [...rest.slice(0, at), { ...card, status }, ...rest.slice(at)];
  return next.every((t, i) => t.id === tasks[i].id && t.status === tasks[i].status) ? tasks : next; // dropped where it already was
}

export const roundEnd = (r: Round) => parseRoundDate(r.end, true);

// ---- Default templates, by contest type. Rubric ids that the round does not have are dropped when a board is created.
const T = (title: string, priority: Priority, dueDaysBefore: number, criterionIds: string[] = []): TemplateTask => ({ title, priority, criterionIds, dueDaysBefore });
const TEMPLATES = {
  hackathon: [
    T("Lock the idea and the user problem", "high", 6, ["insight", "vision"]),
    T("Write the founder memo draft", "high", 4, ["vision", "practicality"]),
    T("Build the clickable prototype", "urgent", 3, ["prototype", "product"]),
    T("Plan cost, data and operations", "medium", 3, ["practicality"]),
    T("Run AI Self-Check and fix the top gaps", "high", 1),
    T("Record the demo and submit", "urgent", 0),
  ],
  pitch: [
    T("Talk to 5 people with the problem", "high", 6, ["problem"]),
    T("Define the solution and why it beats today's options", "high", 5, ["solution"]),
    T("Size the market and the paying customer", "medium", 4, ["market"]),
    T("Draft the pitch deck", "high", 3, ["delivery"]),
    T("Run AI Self-Check and fix the top gaps", "high", 2),
    T("Rehearse and submit", "urgent", 0, ["delivery"]),
  ],
  case: [
    T("Define the problem and its scope", "high", 6),
    T("Research the market and competitors", "medium", 5),
    T("Frame the recommended solution", "high", 4),
    T("Build the numbers behind it", "medium", 3),
    T("Write the slides", "high", 2),
    T("Run AI Self-Check and submit", "urgent", 0),
  ],
} satisfies Record<string, TemplateTask[]>;

export function templateFor(c: Competition): TemplateTask[] {
  if (c.boardTemplate?.length) return c.boardTemplate;
  const tags = c.tags.join(" ").toLowerCase();
  return TEMPLATES[tags.includes("pitch") ? "pitch" : tags.includes("case") ? "case" : "hackathon"];
}

const DAY = 86_400_000;
// A due date that already passed (a team that starts late) becomes the round's end, so it is not born overdue by a made-up date.
export function taskFromTemplate(t: TemplateTask, end: Date | null, known: Set<string>, now: number): Task {
  let due: Date | undefined = end ? new Date(end.getTime() - t.dueDaysBefore * DAY) : undefined;
  if (due && end && due.getTime() < now) due = end;
  return { id: crypto.randomUUID(), title: t.title, status: "todo", priority: t.priority, due: due?.toISOString(), criterionIds: t.criterionIds.filter((id) => known.has(id)), subtasks: [] };
}

export function tasksFromTemplate(tpl: TemplateTask[], round: Round, now = Date.now()): Task[] {
  const end = roundEnd(round);
  const known = new Set(round.selfCheck?.enabled ? round.selfCheck.criteria.map((c) => c.id) : []);
  return tpl.map((t) => taskFromTemplate(t, end, known, now));
}

export function newWorkspace(c: Competition, round: Round, teamName: string, memberNames: string[]): Workspace {
  return {
    id: crypto.randomUUID(), competitionId: c.id, roundId: round.id, teamName,
    members: memberNames.map((name) => ({ id: crypto.randomUUID(), name })),
    tasks: tasksFromTemplate(templateFor(c), round),
    links: { github: "", figma: "", slides: "", video: "", memo: "" }, version: 1,
  };
}

// ---- Validation. Everything from the client is untrusted.
export const MAX_TEMPLATE_TASKS = 12;
// An organizer's board template. Rubric ids are only checked for shape here: a round that lacks one drops it when a board is made.
// An empty list is valid and means "use Hustly's default tasks".
export function parseBoardTemplate(v: unknown): TemplateTask[] | string {
  const list = Array.isArray((v as { tasks?: unknown })?.tasks) ? ((v as { tasks: unknown[] }).tasks) : null;
  if (!list) return "Missing task list.";
  if (list.length > MAX_TEMPLATE_TASKS) return `A template has at most ${MAX_TEMPLATE_TASKS} tasks.`;
  const out: TemplateTask[] = [];
  for (const x of list) {
    const t = obj(x), title = str(t.title), raw = t.dueDaysBefore;
    const days = typeof raw === "number" || (typeof raw === "string" && raw.trim() !== "") ? Number(raw) : NaN; // Number(null) and Number("") are 0, which must not pass
    if (!title || title.length > 120) return "Every template task needs a title of up to 120 characters.";
    if (!PRIORITIES.includes(t.priority as Priority)) return "Unknown task priority.";
    if (!Number.isInteger(days) || days < 0 || days > 60) return "Due days must be a whole number from 0 to 60.";
    const ids = arr(t.criterionIds).map(str);
    if (ids.length > 10 || ids.some((i) => !i || i.length > 40)) return "A template task has invalid rubric tags.";
    out.push({ title, priority: t.priority as Priority, criterionIds: [...new Set(ids)], dueDaysBefore: days });
  }
  return out;
}

const MAX_MEMBERS = 8, MAX_SUBTASKS = 10, MAX_BOARD_COMMENTS = 200;
export const MAX_TASKS = 100, MAX_DESCRIPTION = 2000, MAX_COMMENTS = 20, MAX_COMMENT = 500;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function checkName(name: string, what: string): string | null {
  return name && name.length <= 40 ? null : `${what} must be 1 to 40 characters.`;
}
export function checkMembers(names: string[]): string | null {
  if (names.length < 1 || names.length > MAX_MEMBERS) return `A team has 1 to ${MAX_MEMBERS} members.`;
  return names.map((n) => checkName(n, "Member names")).find(Boolean) ?? null;
}

// Turns an untrusted body into what a team may save, or an error message. round gives the rubric ids tasks may point at.
export function parseWorkspaceBody(v: unknown, round: Round): WorkspaceBody | string {
  const b = obj(v);
  const teamName = str(b.teamName);
  const bad = checkName(teamName, "Team name");
  if (bad) return bad;
  const members: Member[] = arr(b.members).map((m) => ({ id: str(obj(m).id), name: str(obj(m).name) }));
  const memberErr = checkMembers(members.map((m) => m.name));
  if (memberErr) return memberErr;
  if (members.some((m) => !m.id || m.id.length > 60) || new Set(members.map((m) => m.id)).size !== members.length) return "Member ids must be unique.";

  const rubric = new Set(round.selfCheck?.enabled ? round.selfCheck.criteria.map((c) => c.id) : []);
  const rawTasks = arr(b.tasks);
  if (rawTasks.length > MAX_TASKS) return `A board has at most ${MAX_TASKS} tasks.`;
  const tasks: Task[] = [];
  for (const x of rawTasks) {
    const t = obj(x);
    const title = str(t.title);
    const due = str(t.due);
    const description = str(t.description);
    const assigneeId = str(t.assigneeId);
    const criterionIds = arr(t.criterionIds).map(str);
    const subtasks = arr(t.subtasks).map((s) => ({ text: str(obj(s).text), done: obj(s).done === true }));
    if (!title || title.length > 120) return "Every task needs a title of up to 120 characters.";
    if (description.length > MAX_DESCRIPTION) return `A task description is at most ${MAX_DESCRIPTION} characters.`;
    if (!STATUSES.includes(t.status as Status)) return "Unknown task status.";
    if (!PRIORITIES.includes(t.priority as Priority)) return "Unknown task priority.";
    if (due && Number.isNaN(Date.parse(due))) return "A task has an invalid due date.";
    if (assigneeId && !members.some((m) => m.id === assigneeId)) return "A task is assigned to someone who is not on the team.";
    if (criterionIds.some((id) => !rubric.has(id))) return "A task points at a rubric criterion this round does not have.";
    if (subtasks.length > MAX_SUBTASKS || subtasks.some((s) => !s.text || s.text.length > 120)) return `Subtasks: up to ${MAX_SUBTASKS}, each 1 to 120 characters.`;
    const id = str(t.id);
    if (!id || id.length > 60) return "Every task needs an id.";
    const comments: Comment[] = arr(t.comments).map((c) => ({ id: str(obj(c).id), by: str(obj(c).by), text: str(obj(c).text), at: str(obj(c).at) }));
    if (comments.length > MAX_COMMENTS) return `A card has at most ${MAX_COMMENTS} comments.`;
    for (const c of comments) {
      if (!c.id || c.id.length > 60 || !c.text || c.text.length > MAX_COMMENT) return `A comment is 1 to ${MAX_COMMENT} characters.`;
      if (!members.some((m) => m.id === c.by)) return "A comment is from someone who is not on the team.";
      if (!c.at || Number.isNaN(Date.parse(c.at))) return "A comment has an invalid time.";
      c.at = new Date(c.at).toISOString();
    }
    if (new Set(comments.map((c) => c.id)).size !== comments.length) return "Comment ids must be unique.";
    tasks.push({ id, title, description: description || undefined, status: t.status as Status, priority: t.priority as Priority, due: due ? new Date(due).toISOString() : undefined, criterionIds: [...new Set(criterionIds)], assigneeId: assigneeId || undefined, subtasks, comments: comments.length ? comments : undefined });
  }
  if (tasks.reduce((n, t) => n + (t.comments?.length ?? 0), 0) > MAX_BOARD_COMMENTS) return `A board has at most ${MAX_BOARD_COMMENTS} comments.`;
  if (new Set(tasks.map((t) => t.id)).size !== tasks.length) return "Task ids must be unique.";

  const rawLinks = obj(b.links);
  const links = Object.fromEntries(LINK_KEYS.map((k) => [k, str(rawLinks[k])])) as Links;
  for (const k of LINK_KEYS) {
    if (!links[k]) continue;
    // Only web links: these are rendered as <a href>, and javascript: or data: URLs must never get through.
    let ok = links[k].length <= 300;
    try { ok = ok && /^https?:$/.test(new URL(links[k]).protocol); } catch { ok = false; }
    if (!ok) return `The ${k} link must be a web address starting with http:// or https://.`;
  }
  return { teamName, members, tasks, links };
}
