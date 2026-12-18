import { NextResponse } from "next/server";
import { geminiReview } from "@/lib/providers/gemini";
import { rateLimited } from "@/lib/rateLimit";
import { canSimulate, reviewDraft } from "@/lib/review";
import { getCompetition } from "@/lib/store";

const MAX_CHARS = 20_000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// The client sends only ids and the draft. The rubric and the on/off switch come from the server's own copy.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const draft = typeof body?.draft === "string" ? body.draft.trim() : "";
  if (!draft) return fail("Paste your draft first.", 400);
  if (draft.length > MAX_CHARS) return fail("Draft is too long (20,000 characters max).", 413);

  const round = getCompetition(String(body?.competitionId))?.rounds.find((r) => r.id === String(body?.roundId));
  if (!round) return fail("Round not found.", 404);
  if (!round.selfCheck?.enabled) return fail("AI Self-Check is not enabled for this round.", 403);
  const { criteria, guardrails } = round.selfCheck;

  const key = process.env.GEMINI_API_KEY;
  if (key) {
    // Only paid calls count: invalid requests and the free simulated review are not limited.
    if (rateLimited(req)) return fail("Too many reviews. Wait a minute and try again.", 429);
    try {
      return NextResponse.json(await geminiReview({ draft, criteria, guardrails }, key));
    } catch (e) {
      console.error("review failed:", e instanceof Error ? e.message : e);
      return fail("The AI review failed. Try again in a moment.", 502);
    }
  }
  if (canSimulate(criteria)) return NextResponse.json(reviewDraft(draft, criteria));
  return fail("AI review is not configured for this rubric. Set GEMINI_API_KEY on the server.", 503);
}
