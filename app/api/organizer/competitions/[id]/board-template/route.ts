import { NextResponse } from "next/server";
import { organizerError } from "@/lib/organizerAuth";
import { setBoardTemplate } from "@/lib/store";
import { parseBoardTemplate } from "@/lib/workspace";

// The organizer's starter tasks for every team board in this competition. An empty list goes back to Hustly's defaults.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = organizerError(req);
  if (denied) return denied;
  const text = await req.text();
  if (text.length > 50_000) return NextResponse.json({ error: "The template is too large." }, { status: 413 });
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* handled by the parser */ }
  const tasks = parseBoardTemplate(body);
  if (typeof tasks === "string") return NextResponse.json({ error: tasks }, { status: 400 });
  if (!(await setBoardTemplate((await params).id, tasks))) return NextResponse.json({ error: "Competition not found." }, { status: 404 });
  return NextResponse.json({ tasks });
}
