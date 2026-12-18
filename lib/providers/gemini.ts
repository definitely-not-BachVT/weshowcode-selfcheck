import { JSON_SCHEMA } from "./prompt";
import type { Call } from "./types";

type Schema = Record<string, unknown>;
// Gemini wants uppercase type names and does not take additionalProperties.
const toGemini = (n: unknown): unknown =>
  Array.isArray(n) ? n.map(toGemini)
  : n && typeof n === "object"
    ? Object.fromEntries(Object.entries(n as Schema).filter(([k]) => k !== "additionalProperties").map(([k, v]) => [k, k === "type" ? String(v).toUpperCase() : toGemini(v)]))
    : n;

export const callGemini: Call = async ({ system, user, apiKey, model, schema = JSON_SCHEMA }) => {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: toGemini(schema) },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`, { cause: res.status });
  const data = await res.json();
  return JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
};
