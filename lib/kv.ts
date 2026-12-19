// Upstash Redis over REST (plain fetch, no dependency). Without the env vars every store falls back to process memory.
// shortcut: memory fallback only suits one local process; on serverless (Vercel) the Redis vars must be set.
const url = () => process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
export const kvEnabled = () => Boolean(url() && token());

// One command, e.g. kv("GET", key). The error text never includes the response body or the token.
export async function kv(...cmd: (string | number)[]): Promise<unknown> {
  const res = await fetch(url()!, { method: "POST", headers: { Authorization: `Bearer ${token()}`, "content-type": "application/json" }, body: JSON.stringify(cmd), cache: "no-store" });
  const j = (await res.json().catch(() => null)) as { result?: unknown; error?: string } | null;
  if (!res.ok || !j || j.error) throw new Error("Storage request failed.");
  return j.result;
}
