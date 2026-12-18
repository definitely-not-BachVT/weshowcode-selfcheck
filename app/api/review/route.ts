import { NextResponse } from "next/server";
import { reviewDraft } from "@/lib/review";

const MAX_CHARS = 20_000;

// Swap the body of reviewDraft for a Gemini call (paid tier) to go live.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const draft = typeof body?.draft === "string" ? body.draft.trim() : "";
  if (!draft) return NextResponse.json({ error: "Paste your draft first." }, { status: 400 });
  if (draft.length > MAX_CHARS) return NextResponse.json({ error: "Draft is too long (20,000 characters max)." }, { status: 413 });
  return NextResponse.json(reviewDraft(draft));
}
