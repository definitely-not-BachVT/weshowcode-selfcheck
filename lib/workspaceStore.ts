import { kv, kvEnabled } from "./kv";
import { withColumns, type Workspace, type WorkspaceBody } from "./workspace";

// Redis when configured (needed on serverless, where memory is per instance); otherwise process memory for local runs.
const g = globalThis as unknown as { __workspaces?: Map<string, Workspace> };
const all = () => (g.__workspaces ??= new Map());
const MAX = 1000;
const TTL = 30 * 24 * 3600; // boards expire 30 days after their last save
const key = (id: string) => `ws:${id}`;

// Map order is least recently used first: reading or saving a board moves it to the end, so a board in use is never the one dropped.
function touch(id: string): Workspace | undefined {
  const m = all(), w = m.get(id);
  if (w) { m.delete(id); m.set(id, w); }
  return w;
}

export async function getWorkspace(id: string): Promise<Workspace | undefined> {
  if (!kvEnabled()) return touch(id);
  const raw = await kv("GET", key(id));
  return typeof raw === "string" ? withColumns(JSON.parse(raw) as Workspace) : undefined;
}

export async function addWorkspace(w: Workspace): Promise<void> {
  if (kvEnabled()) { await kv("SET", key(w.id), JSON.stringify(w), "EX", TTL); return; }
  const m = all();
  if (m.size >= MAX) m.delete(m.keys().next().value!);
  m.set(w.id, w);
}

// Write only if the stored text is still exactly what we read, so a concurrent save is never overwritten.
const CAS = "if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1 end return 0";

// Optimistic locking: a save must name the version it was based on, so two teammates cannot overwrite each other unseen.
export async function saveWorkspace(id: string, body: WorkspaceBody, version: number): Promise<{ ok: true; ws: Workspace } | { ok: false; ws?: Workspace }> {
  if (!kvEnabled()) {
    const cur = touch(id);
    if (!cur || cur.version !== version) return { ok: false, ws: cur && withColumns(cur) };
    const ws = { ...cur, ...body, version: cur.version + 1 };
    all().set(id, ws); // same key: keeps its place at the end
    return { ok: true, ws };
  }
  let cur: Workspace | undefined;
  for (let i = 0; i < 3; i++) {
    const raw = await kv("GET", key(id));
    if (typeof raw !== "string") return { ok: false };
    cur = JSON.parse(raw) as Workspace;
    if (cur.version !== version) return { ok: false, ws: withColumns(cur) };
    const ws = { ...cur, ...body, version: cur.version + 1 };
    if ((await kv("EVAL", CAS, 1, key(id), raw, JSON.stringify(ws), TTL)) === 1) return { ok: true, ws };
  }
  return { ok: false, ws: cur && withColumns(cur) }; // still racing after 3 tries: the client reloads the latest copy
}
