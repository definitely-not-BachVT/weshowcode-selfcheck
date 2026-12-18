const HOUR = 3_600_000;
const MAX_IPS = 5000;
const hits = new Map<string, number[]>();
const all: number[] = [];

// shortcut: per-process memory. Behind a hosting edge limiter this can go.
// x-forwarded-for is trusted only when TRUSTED_PROXY=1 (a proxy that overwrites it, such as Vercel);
// otherwise everyone shares one bucket, which is strict but cannot be spoofed.
// The hourly cap bounds total spend on the AI key even if per-IP limits are dodged.
// Call it right before a paid AI call: only allowed calls are counted.
export function rateLimited(req: Request, max = 10, windowMs = 60_000, hourlyCap = Number(process.env.REVIEW_HOURLY_CAP ?? 300)): boolean {
  const now = Date.now();
  while (all.length && now - all[0] >= HOUR) all.shift();

  const forwarded = process.env.TRUSTED_PROXY === "1" ? req.headers.get("x-forwarded-for")?.split(",")[0].trim() : "";
  const ip = forwarded || "shared";
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(ip, recent);
    return true;
  }
  if (all.length >= hourlyCap) return true; // checked after the per-IP limit, so one client cannot drain it by being blocked
  hits.delete(ip); // re-insert below so the Map order stays oldest-first
  if (hits.size >= MAX_IPS) hits.delete(hits.keys().next().value!);
  hits.set(ip, [...recent, now]);
  if (hourlyCap !== Infinity) all.push(now);
  return false;
}
