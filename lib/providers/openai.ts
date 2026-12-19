import { JSON_SCHEMA } from "./prompt";
import type { Call } from "./types";

// DeepSeek speaks the same API, so both share this file. DeepSeek only supports plain JSON mode,
// so for it the schema is written into the prompt; toReview checks the answer either way.
function chat(label: string, url: string, strictSchema: boolean): Call {
  return async ({ system, user, apiKey, model, schema = JSON_SCHEMA }) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: strictSchema ? system : `${system}\nAnswer with one JSON object that follows this JSON Schema:\n${JSON.stringify(schema)}` },
          { role: "user", content: user },
        ],
        response_format: strictSchema ? { type: "json_schema", json_schema: { name: "review", strict: true, schema } } : { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`, { cause: res.status });
    const data = await res.json();
    return JSON.parse(data?.choices?.[0]?.message?.content ?? "");
  };
}

export const callOpenAI = chat("OpenAI", "https://api.openai.com/v1/chat/completions", true);
export const callDeepSeek = chat("DeepSeek", "https://api.deepseek.com/chat/completions", false);
