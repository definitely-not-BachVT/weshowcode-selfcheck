import { notFound } from "next/navigation";
import { connection } from "next/server";
import Board from "@/components/workspace/Board";
import { getCompetition } from "@/lib/store";
import { roundEnd } from "@/lib/workspace";
import { getWorkspace } from "@/lib/workspaceStore";

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // the store is in memory, so this page must not be prerendered
  const ws = await getWorkspace((await params).id);
  const comp = ws && await getCompetition(ws.competitionId);
  const round = comp?.rounds.find((r) => r.id === ws?.roundId);
  if (!ws || !comp || !round) notFound();
  // Only criterion names go to the browser, never the AI grading rules.
  const criteria = round.selfCheck?.enabled ? round.selfCheck.criteria.map((c) => ({ id: c.id, name: c.name })) : [];
  const milestones = comp.rounds.map((r) => ({ id: r.id, name: r.name, end: roundEnd(r)?.toISOString() ?? null }));
  return <Board initial={ws} roundName={`${comp.name} · ${round.name}`} roundId={round.id} competitionId={comp.id} milestones={milestones} criteria={criteria} aiPlan={!!round.selfCheck?.enabled && !!round.selfCheck.aiPlan} />;
}
