// A provider is one function: prompt in, raw JSON out. lib/providers/index.ts adds the shared prompt and score checks.
// schema is a JSON Schema for the answer; the default is the review schema (lib/providers/prompt.ts).
export type Call = (input: { system: string; user: string; apiKey: string; model: string; schema?: object }) => Promise<unknown>;
