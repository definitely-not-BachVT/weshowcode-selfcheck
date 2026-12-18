import { JSON_SCHEMA } from "./prompt";
import type { Call } from "./types";

// Forcing a tool call is how the Messages API returns schema-shaped JSON.
export const callClaude: Call = async ({ system, user, apiKey, model }) => {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({
      model, max_tokens: 4096, temperature: 0.2, system,
      messages: [{ role: "user", content: user }],
      tools: [{ name: "submit_review", description: "Submit the review of the draft.", input_schema: JSON_SCHEMA }],
      tool_choice: { type: "tool", name: "submit_review" },
    }),
  });
  if (!res.ok) throw new Error(`Claude HTTP ${res.status}`, { cause: res.status });
  const data = await res.json();
  return (data?.content as { type?: string; input?: unknown }[] | undefined)?.find((b) => b.type === "tool_use")?.input;
};
