import type { Workspace, WorkspaceBody } from "./workspace";

// shortcut: in memory on this server process, so boards are lost on restart. Swap for the hustlyspace database.
const g = globalThis as unknown as { __workspaces?: Map<string, Workspace> };
const all = () => (g.__workspaces ??= new Map());
const MAX = 1000;

// Map order is least recently used first: reading or saving a board moves it to the end, so a board in use is never the one dropped.
function touch(id: string): Workspace | undefined {
  const m = all(), w = m.get(id);
  if (w) { m.delete(id); m.set(id, w); }
  return w;
}
export const getWorkspace = touch;

export function addWorkspace(w: Workspace) {
  const m = all();
  if (m.size >= MAX) m.delete(m.keys().next().value!);
  m.set(w.id, w);
}

// Optimistic locking: a save must name the version it was based on, so two teammates cannot overwrite each other unseen.
export function saveWorkspace(id: string, body: WorkspaceBody, version: number): { ok: true; ws: Workspace } | { ok: false; ws?: Workspace } {
  const cur = touch(id);
  if (!cur || cur.version !== version) return { ok: false, ws: cur };
  const ws = { ...cur, ...body, version: cur.version + 1 };
  all().set(id, ws); // same key: keeps its place at the end
  return { ok: true, ws };
}
