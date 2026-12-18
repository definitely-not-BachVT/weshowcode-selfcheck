import type { Criterion } from "../contests";
import type { Review } from "../review";

// Every AI provider (Gemini now, Claude later) is a function with this shape.
export type ReviewInput = { draft: string; criteria: Criterion[]; guardrails: string };
export type Provider = (input: ReviewInput, apiKey: string) => Promise<Review>;
