import type { SelfCheck } from "../contests";
import type { Review } from "../review";
import { callClaude } from "./claude";
import { callGemini } from "./gemini";
import { callDeepSeek, callOpenAI } from "./openai";
import { PROVIDERS, type ProviderId } from "./catalog";
import { buildSystemPrompt, toReview, wrapDraft } from "./prompt";
import type { Call } from "./types";

const CALLS: Record<ProviderId, Call> = { gemini: callGemini, claude: callClaude, openai: callOpenAI, deepseek: callDeepSeek };
// Where Hustly's own key for each provider is read from. Only the server ever sees these.
export const HUSTLY_KEY_ENV: Record<ProviderId, string> = { gemini: "GEMINI_API_KEY", claude: "ANTHROPIC_API_KEY", openai: "OPENAI_API_KEY", deepseek: "DEEPSEEK_API_KEY" };

export const hustlyKey = (p: ProviderId) => process.env[HUSTLY_KEY_ENV[p]] ?? "";
// GEMINI_MODEL keeps working as the default for Hustly's Gemini key.
const defaultModel = (p: ProviderId) => (p === "gemini" ? process.env.GEMINI_MODEL : undefined) ?? PROVIDERS[p].model;

// The HTTP status of a failed provider call, if there was one (never the key or the response body).
export const failureStatus = (e: unknown) => (e instanceof Error && typeof e.cause === "number" ? e.cause : 0);

// One call to the round's provider. The caller checks the answer: model output is never trusted.
export function ask(selfCheck: SelfCheck, input: { system: string; user: string; schema?: object }, apiKey: string): Promise<unknown> {
  const { provider, model } = selfCheck.aiProvider;
  return CALLS[provider]({ ...input, apiKey, model: model || defaultModel(provider) });
}

export async function review(selfCheck: SelfCheck, draft: string, apiKey: string): Promise<Review> {
  return toReview(await ask(selfCheck, { system: buildSystemPrompt(selfCheck), user: wrapDraft(draft) }, apiKey), selfCheck);
}
