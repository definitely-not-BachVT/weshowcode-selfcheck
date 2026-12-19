import type { Task, Workspace } from "@/lib/workspace";
import { Badge } from "@/components/ui";
import { teamLoad } from "@/lib/workspaceView";

export default function TeamLoad({ ws, tasks, now }: { ws: Pick<Workspace, "members">; tasks: Task[]; now: number }) {
  const { members, unassigned } = teamLoad(ws.members, tasks, now);
  const max = Math.max(1, ...members.map((m) => m.open));
  return (
    <section aria-labelledby="load-h" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <h2 id="load-h" className="text-[15px] font-semibold">Team load</h2>
      <ul className="flex flex-col gap-3">
        {members.map((m) => (
          <li key={m.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-[15px] font-medium">
              <span>{m.name}</span>
              <span className="flex items-center gap-2">
                {m.overdue > 0 && <Badge tone="danger">{m.overdue} overdue</Badge>}
                <span className="text-muted">{m.open} open</span>
              </span>
            </div>
            <div aria-hidden className="h-1.5 rounded-full bg-inset"><div className="h-full rounded-full bg-ok" style={{ width: `${(m.open / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      {unassigned > 0 && <p className="text-[13px] font-medium text-text">{unassigned} open {unassigned === 1 ? "task has" : "tasks have"} nobody assigned.</p>}
    </section>
  );
}
