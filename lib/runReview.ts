import { NextResponse } from "next/server";
import type { SelfCheck } from "./contests";
import { failureStatus, hustlyKey, review } from "./providers";
import { PROVIDERS } from "./providers/catalog";
import { rateLimited, scopeLimited } from "./rateLimit";
import { canSimulate, reviewDraft } from "./review";

export const MAX_CHARS = 20_000;
export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// What a failed provider call means for whoever sees it. The key and the provider's body never appear.
// detail is true only for organizers: participants must not learn that an organizer's key is bad or out of quota.
export function providerFailure(e: unknown, label: string, detail: boolean) {
  const status = failureStatus(e);
  console.error("review failed:", e instanceof Error ? e.message : "unknown");
  if (detail && (status === 401 || status === 403)) return fail(`${label} rejected the API key. Check the key and try again.`, 400);
  if (detail && status === 429) return fail(`${label} says the quota is used up or too many requests. Try again later.`, 502);
  return fail("The AI review failed. Try again in a moment.", 502);
}

// Shared by every AI feature: use the round's AI provider and key, or `simulate` when Hustly has no key for that provider
// (null means there is no simulation). scope names the round, so an organizer's own key has a cap of its own
// (OWN_KEY_HOURLY_CAP per round per hour, shared by all features).
export async function runAi(req: Request, selfCheck: SelfCheck, scope: string, detail: boolean, simulate: (() => unknown) | null, call: (key: string) => Promise<unknown>) {
  const { source, provider, apiKey } = selfCheck.aiProvider;
  const own = source === "own";
  const key = own ? (apiKey ?? "") : hustlyKey(provider);
  if (!key) {
    if (!own && simulate) return NextResponse.json(simulate());
    return fail(own ? "No API key is saved for this round." : `AI review is not configured for this rubric. Hustly has no ${PROVIDERS[provider].label} key on the server.`, 503);
  }
  // Only paid calls count. Hustly's key also has a server-wide hourly cap; an organizer's own key does not spend it.
  if (rateLimited(req, 10, 60_000, own ? Infinity : undefined)) return fail("Too many reviews. Wait a minute and try again.", 429);
  if (own && await scopeLimited(scope, Number(process.env.OWN_KEY_HOURLY_CAP ?? 100))) return fail("This round has reached its hourly review limit. Try again later.", 429);
  try {
    return NextResponse.json(await call(key));
  } catch (e) {
    return providerFailure(e, PROVIDERS[provider].label, detail);
  }
}

// The participant review and the organizer's "Test Rubric".
export const runReview = (req: Request, draft: string, selfCheck: SelfCheck, scope: string, detail = false) =>
  runAi(req, selfCheck, scope, detail, canSimulate(selfCheck) ? () => reviewDraft(draft, selfCheck.criteria) : null, (key) => review(selfCheck, draft, key));
