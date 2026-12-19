import { fail, MAX_CHARS, runReview } from "@/lib/runReview";
import { getCompetition } from "@/lib/store";

// The client sends only ids and the draft. The rubric and the on/off switch come from the server's own copy.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const draft = typeof body?.draft === "string" ? body.draft.trim() : "";
  if (!draft) return fail("Paste your draft first.", 400);
  if (draft.length > MAX_CHARS) return fail("Draft is too long (20,000 characters max).", 413);

  const competitionId = String(body?.competitionId);
  const round = (await getCompetition(competitionId))?.rounds.find((r) => r.id === String(body?.roundId));
  if (!round) return fail("Round not found.", 404);
  if (!round.selfCheck?.enabled) return fail("AI Self-Check is not enabled for this round.", 403);

  return runReview(req, draft, round.selfCheck, `${competitionId}/${round.id}`);
}
