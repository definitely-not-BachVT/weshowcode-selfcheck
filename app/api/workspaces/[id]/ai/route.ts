import { ask } from "@/lib/providers";
import { fail, runAi } from "@/lib/runReview";
import { buildPlanInput, buildPlanPrompt, daysLeft, MAX_IDEA, REVIEW_SCHEMA, simulateReview, simulateSuggestions, SUGGEST_SCHEMA, toPlanReview, toSuggestions, type Mode } from "@/lib/planAi";
import { getCompetition } from "@/lib/store";
import { getWorkspace } from "@/lib/workspaceStore";

// AI help with the team's plan: "suggest" proposes tasks, "review" checks the plan against the rubric.
// The board is read from the server copy, never taken from the request, and the board's id is the team's access.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await getWorkspace((await params).id);
  if (!ws) return fail("Board not found.", 404);
  const body = await req.json().catch(() => null);
  const mode = body?.mode as Mode;
  if (mode !== "suggest" && mode !== "review") return fail("Unknown mode.", 400);
  const idea = typeof body?.idea === "string" ? body.idea : "";
  if (idea.length > MAX_IDEA) return fail(`The idea is too long (${MAX_IDEA} characters max).`, 413);

  const comp = await getCompetition(ws.competitionId);
  const round = comp?.rounds.find((r) => r.id === ws.roundId);
  const sc = round?.selfCheck;
  if (!comp || !round || !sc?.enabled || !sc.aiPlan) return fail("AI planning is not turned on for this round.", 403);

  const now = Date.now();
  const system = buildPlanPrompt(mode, sc, daysLeft(round, now));
  const user = buildPlanInput(ws, idea, now);
  const suggest = mode === "suggest";
  return runAi(
    req, sc, `${comp.id}/${round.id}`, false,
    suggest ? () => simulateSuggestions(ws, sc) : () => simulateReview(ws, sc, now),
    async (key) => suggest
      ? toSuggestions(await ask(sc, { system, user, schema: SUGGEST_SCHEMA }, key), sc)
      : toPlanReview(await ask(sc, { system, user, schema: REVIEW_SCHEMA }, key), sc),
  );
}
