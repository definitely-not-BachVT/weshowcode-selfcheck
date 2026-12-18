// Client-safe list of AI providers an organizer can pick. No secrets here: env var names live in lib/providers/index.ts.
export type ProviderId = "gemini" | "claude" | "openai" | "deepseek";
export const PROVIDERS: Record<ProviderId, { label: string; model: string }> = {
  gemini: { label: "Google Gemini", model: "gemini-2.5-flash" },
  claude: { label: "Anthropic Claude", model: "claude-sonnet-5-5" },
  openai: { label: "OpenAI", model: "gpt-4.1-mini" },
  deepseek: { label: "DeepSeek", model: "deepseek-chat" },
};
export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];
// The model name goes into a URL for Gemini, so only plain model-name characters are allowed.
export const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;
