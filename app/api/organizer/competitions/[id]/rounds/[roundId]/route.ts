import { NextResponse } from "next/server";
import { parseSelfCheck, redact } from "@/lib/contests";
import { organizerError } from "@/lib/organizerAuth";
import { getSelfCheck, setSelfCheck } from "@/lib/store";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; roundId: string }> }) {
  const denied = organizerError(req);
  if (denied) return denied;

  const { id, roundId } = await params;
  const old = await getSelfCheck(id, roundId);
  const selfCheck = parseSelfCheck(await req.json().catch(() => null), old && { provider: old.aiProvider.provider, apiKey: old.aiProvider.apiKey });
  if (typeof selfCheck === "string") return NextResponse.json({ error: selfCheck }, { status: 400 });

  if (!(await setSelfCheck(id, roundId, selfCheck))) return NextResponse.json({ error: "Round not found." }, { status: 404 });
  return NextResponse.json(redact(selfCheck));
}
