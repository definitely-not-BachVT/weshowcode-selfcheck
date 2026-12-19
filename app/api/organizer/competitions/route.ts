import { NextResponse } from "next/server";
import { redactCompetition } from "@/lib/contests";
import { organizerError } from "@/lib/organizerAuth";
import { listCompetitions } from "@/lib/store";

// Organizer-only: includes guardrails and AI rules, which participants never see. API keys are replaced by a hint.
export async function GET(req: Request) {
  return organizerError(req) ?? NextResponse.json((await listCompetitions()).map(redactCompetition));
}
