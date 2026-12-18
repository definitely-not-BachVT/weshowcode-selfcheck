// A provider is one function: prompt in, raw JSON out. lib/providers/index.ts adds the shared prompt and score checks.
export type Call = (input: { system: string; user: string; apiKey: string; model: string }) => Promise<unknown>;
