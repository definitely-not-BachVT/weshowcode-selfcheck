import { NextResponse } from "next/server";
import { emptyGrading, parseSelfCheck, type SelfCheck } from "@/lib/contests";
import { organizerError } from "@/lib/organizerAuth";
import { providerFailure, fail } from "@/lib/runReview";
import { review } from "@/lib/providers";
import { PROVIDERS } from "@/lib/providers/catalog";
import { rateLimited, scopeLimited } from "@/lib/rateLimit";
import { getSelfCheck } from "@/lib/store";

// Organizer-only: checks that a key works by running one tiny review with it. Costs a fraction of a cent.
export async function POST(req: Request) {
  const denied = organizerError(req);
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const old = await getSelfCheck(String(body?.competitionId), String(body?.roundId));
  // Reuse the real validation for the provider, model and key, on a one-criterion stand-in rubric.
  const probe = parseSelfCheck(
    {
      enabled: true,
      aiProvider: { source: "own", provider: body?.provider, model: body?.model, apiKey: body?.apiKey },
      criteria: [{ id: "ping", name: "Ping", weight: 100, maxPoints: 10, asks: "Is this a greeting?", aiGrading: emptyGrading() }],
    },
    old && { provider: old.aiProvider.provider, apiKey: old.aiProvider.apiKey },
  );
  if (typeof probe === "string") return fail(probe, 400);
  const sc: SelfCheck = probe;

  if (rateLimited(req, 10, 60_000, Infinity)) return fail("Too many tests. Wait a minute and try again.", 429);
  if (await scopeLimited(`test-key/${String(body?.competitionId)}/${String(body?.roundId)}`, 20)) return fail("Too many key tests for this round this hour. Try again later.", 429);
  try {
    await review(sc, "Hello.", sc.aiProvider.apiKey!);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return providerFailure(e, PROVIDERS[sc.aiProvider.provider].label, true);
  }
}
