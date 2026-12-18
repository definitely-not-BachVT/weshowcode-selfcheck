const hits = new Map<string, number[]>();

// shortcut: per-process memory, and it trusts x-forwarded-for. Use the host's edge rate limiter in production.
export function rateLimited(req: Request, max = 10, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(ip, recent);
    return true;
  }
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...recent, now]);
  return false;
}
