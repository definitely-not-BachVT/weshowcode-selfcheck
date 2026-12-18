import { NextResponse } from "next/server";
import { parseSelfCheck } from "@/lib/contests";
import { organizerError } from "@/lib/organizerAuth";
import { setSelfCheck } from "@/lib/store";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; roundId: string }> }) {
  const denied = organizerError(req);
  if (denied) return denied;

  const selfCheck = parseSelfCheck(await req.json().catch(() => null));
  if (typeof selfCheck === "string") return NextResponse.json({ error: selfCheck }, { status: 400 });

  const { id, roundId } = await params;
  if (!setSelfCheck(id, roundId, selfCheck)) return NextResponse.json({ error: "Round not found." }, { status: 404 });
  return NextResponse.json(selfCheck);
}
