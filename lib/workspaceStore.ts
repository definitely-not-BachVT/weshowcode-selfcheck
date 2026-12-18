import type { Workspace, WorkspaceBody } from "./workspace";

// shortcut: in memory on this server process, so boards are lost on restart. Swap for the hustlyspace database.
const g = globalThis as unknown as { __workspaces?: Map<string, Workspace> };
const all = () => (g.__workspaces ??= new Map());
const MAX = 1000; // oldest board goes first, so memory stays bounded

export const getWorkspace = (id: string) => all().get(id);

export function addWorkspace(w: Workspace) {
  const m = all();
  if (m.size >= MAX) m.delete(m.keys().next().value!);
  m.set(w.id, w);
}

// Optimistic locking: a save must name the version it was based on, so two teammates cannot overwrite each other unseen.
export function saveWorkspace(id: string, body: WorkspaceBody, version: number): { ok: true; ws: Workspace } | { ok: false; ws?: Workspace } {
  const cur = all().get(id);
  if (!cur || cur.version !== version) return { ok: false, ws: cur };
  const ws = { ...cur, ...body, version: cur.version + 1 };
  all().set(id, ws);
  return { ok: true, ws };
}
