import { parseSelfCheck } from "@/lib/contests";
import { organizerError } from "@/lib/organizerAuth";
import { fail, MAX_CHARS, runReview } from "@/lib/runReview";
import { getSelfCheck } from "@/lib/store";

// Organizer-only "Test Rubric": judge a sample with the settings being edited, before they are saved.
// Nothing is stored. Same validation as saving, and the same paid-call limit as participants.
// competitionId and roundId only tell us which saved key to reuse when the key box was left empty.
export async function POST(req: Request) {
  const denied = organizerError(req);
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const draft = typeof body?.draft === "string" ? body.draft.trim() : "";
  if (!draft) return fail("Paste a sample answer first.", 400);
  if (draft.length > MAX_CHARS) return fail("Sample is too long (20,000 characters max).", 413);

  const old = await getSelfCheck(String(body?.competitionId), String(body?.roundId));
  const selfCheck = parseSelfCheck(body?.selfCheck, old && { provider: old.aiProvider.provider, apiKey: old.aiProvider.apiKey });
  if (typeof selfCheck === "string") return fail(selfCheck, 400);
  if (!selfCheck.enabled) return fail("Turn Self-Check on to test the rubric.", 400);

  // Organizer tests have their own scope so they cannot eat the participants' hourly allowance, and the other way round.
  return runReview(req, draft, selfCheck, `test/${String(body?.competitionId)}/${String(body?.roundId)}`, true);
}
