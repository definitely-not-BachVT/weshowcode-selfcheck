import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// shortcut: one shared passcode for the demo. Real organizer login belongs to hustlyspace's auth.
// Without ORGANIZER_TOKEN, local development accepts "demo"; production refuses until it is set.
export function organizerError(req: Request): NextResponse | null {
  const expected = process.env.ORGANIZER_TOKEN ?? (process.env.NODE_ENV === "production" ? "" : "demo");
  if (!expected) return NextResponse.json({ error: "Organizer access is not configured." }, { status: 503 });
  const got = Buffer.from(req.headers.get("x-organizer-token") ?? "");
  const want = Buffer.from(expected);
  const ok = got.length === want.length && timingSafeEqual(got, want);
  return ok ? null : NextResponse.json({ error: "Wrong organizer passcode." }, { status: 401 });
}
