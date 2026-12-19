import { NextResponse } from "next/server";
import { fail } from "@/lib/runReview";
import { getCompetition } from "@/lib/store";
import { parseWorkspaceBody } from "@/lib/workspace";
import { getWorkspace, saveWorkspace } from "@/lib/workspaceStore";

// The id is a random UUID and is the only access control: whoever has the link is on the team.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await getWorkspace((await params).id);
  return ws ? NextResponse.json(ws) : fail("Board not found.", 404);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cur = await getWorkspace(id);
  if (!cur) return fail("Board not found.", 404);

  const text = await req.text();
  if (text.length > 200_000) return fail("The board is too large.", 413);
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* handled below */ }
  const round = (await getCompetition(cur.competitionId))?.rounds.find((r) => r.id === cur.roundId);
  if (!round) return fail("Round not found.", 404);
  const version = (body as { version?: unknown } | null)?.version;
  if (!Number.isInteger(version)) return fail("Missing version.", 400);

  const parsed = parseWorkspaceBody(body, round);
  if (typeof parsed === "string") return fail(parsed, 400);

  const res = await saveWorkspace(id, parsed, version as number);
  // 409 carries the newest copy, so the client can show it and let the team redo their change on top.
  return res.ok ? NextResponse.json(res.ws) : NextResponse.json({ error: "Someone else changed the board. Showing the latest version.", workspace: res.ws }, { status: 409 });
}
