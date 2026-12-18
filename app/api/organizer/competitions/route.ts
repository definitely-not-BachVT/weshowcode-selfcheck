import { NextResponse } from "next/server";
import { organizerError } from "@/lib/organizerAuth";
import { listCompetitions } from "@/lib/store";

// Organizer-only: includes guardrails, which participants never see.
export async function GET(req: Request) {
  return organizerError(req) ?? NextResponse.json(listCompetitions());
}
