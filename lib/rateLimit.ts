import { kv, kvEnabled } from "./kv";

const HOUR = 3_600_000;
const MAX_IPS = 5000;
const hits = new Map<string, number[]>();
const all: number[] = [];

// shortcut: per-process memory. Behind a hosting edge limiter this can go.
// x-forwarded-for is trusted only when TRUSTED_PROXY=1 (a proxy that overwrites it, such as Vercel);
// otherwise everyone shares one bucket, which is strict but cannot be spoofed.
// The hourly cap bounds total spend on the AI key even if per-IP limits are dodged.
// The caller's IP, or "shared" when it cannot be trusted (see above).
export function clientIp(req: Request): string {
  const forwarded = process.env.TRUSTED_PROXY === "1" ? req.headers.get("x-forwarded-for")?.split(",")[0].trim() : "";
  return forwarded || "shared";
}

// Call it right before a paid AI call: only allowed calls are counted.
export function rateLimited(req: Request, max = 10, windowMs = 60_000, hourlyCap = Number(process.env.REVIEW_HOURLY_CAP ?? 300)): boolean {
  const now = Date.now();
  while (all.length && now - all[0] >= HOUR) all.shift();

  const ip = clientIp(req);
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

// Hourly cap per key. Each limiter has its own map, so churn in one (many IPs) can never evict another (a spend cap).
// Memory path counts only allowed calls and is per process; the Redis path is shared by all instances.
const COUNT = "local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('EXPIRE',KEYS[1],3600) end return n";
function hourlyLimiter(name: string) {
  const keys = new Map<string, number[]>();
  return async (key: string, cap: number): Promise<boolean> => {
    // shortcut: with Redis this is a fixed one-hour window that also counts blocked calls; the memory path below is sliding.
    if (kvEnabled()) return Number(await kv("EVAL", COUNT, 1, `rl:${name}:${key}`)) > cap;
    const now = Date.now();
    const recent = (keys.get(key) ?? []).filter((t) => now - t < HOUR);
    if (recent.length >= cap) {
      keys.set(key, recent);
      return true;
    }
    keys.delete(key); // re-insert below so the Map order stays oldest-first
    if (keys.size >= MAX_IPS) keys.delete(keys.keys().next().value!);
    keys.set(key, [...recent, now]);
    return false;
  };
}
// For spend that falls on someone other than Hustly (an organizer's own API key): key is "competition/round".
export const scopeLimited = hourlyLimiter("scope");
// New boards per IP. Evicting an old IP here only forgets its count.
export const ipLimited = hourlyLimiter("ip");
