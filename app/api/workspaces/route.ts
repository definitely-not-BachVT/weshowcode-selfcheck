import { NextResponse } from "next/server";
import { fail } from "@/lib/runReview";
import { clientIp, ipLimited, scopeLimited } from "@/lib/rateLimit";
import { getCompetition } from "@/lib/store";
import { checkMembers, checkName, newWorkspace } from "@/lib/workspace";
import { addWorkspace } from "@/lib/workspaceStore";

// Creates a team board for one round, from the organizer's template or Hustly's default. The returned id is the team's secret link.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const comp = await getCompetition(String(body?.competitionId));
  const round = comp?.rounds.find((r) => r.id === String(body?.roundId));
  if (!comp || !round) return fail("Round not found.", 404);

  const teamName = typeof body?.teamName === "string" ? body.teamName.trim() : "";
  const names: string[] = (Array.isArray(body?.memberNames) ? body.memberNames : []).map((n: unknown) => (typeof n === "string" ? n.trim() : ""));
  const bad = checkName(teamName, "Team name") ?? checkMembers(names);
  if (bad) return fail(bad, 400);

  // No login here, so creation is capped per hour: per IP when the IP can be trusted (TRUSTED_PROXY), and for the whole server.
  const ip = clientIp(req);
  if (ip !== "shared" && await ipLimited(ip, 10)) return fail("Too many new boards from your network. Try again later.", 429);
  if (await scopeLimited("workspace-create", Number(process.env.WORKSPACE_HOURLY_CAP ?? 60))) return fail("Too many new boards right now. Try again later.", 429);

  const ws = newWorkspace(comp, round, teamName, names);
  await addWorkspace(ws);
  return NextResponse.json(ws, { status: 201 });
}
