import { MODEL_RE, PROVIDER_IDS, type ProviderId } from "./providers/catalog";
import { RULES } from "./review";

export type ScoringMode = "weighted_percentage" | "points";
export type Strictness = "lenient" | "balanced" | "strict";
export type ScoringConfig = { mode: ScoringMode; scaleMax: number; strictness: Strictness; globalPrompt: string };
export type ScoreBand = { min: number; max: number; label: string; description: string };
export type Example = { sampleInput: string; expectedScore: number; rationale: string };
// Organizer-only: how the AI should judge one criterion. Never sent to participants.
export type AiGrading = { instructions: string; scoreBands: ScoreBand[]; examples: Example[] };
// weight is used in "weighted_percentage" mode, maxPoints in "points" mode; both are kept so switching mode loses nothing.
export type Criterion = { id: string; name: string; weight: number; maxPoints: number; asks: string; aiGrading: AiGrading };
// Who pays for the AI. "hustly": the server's own key. "own": the organizer's key, kept on the server and never sent back
// (the client only ever sees keyHint). apiKey on a form is a newly typed key; empty keeps the stored one.
export type AiProvider = { source: "hustly" | "own"; provider: ProviderId; model: string; apiKey?: string; keyHint?: string };
// aiPlan: teams may ask the AI to suggest and review their Workspace plan against this rubric.
export type SelfCheck = { enabled: boolean; aiPlan?: boolean; scoringConfig: ScoringConfig; aiProvider: AiProvider; criteria: Criterion[]; guardrails: string };
export type Round = { id: string; name: string; description: string; start: string; end: string; selfCheck?: SelfCheck };
// An organizer's starter board for a competition (see lib/workspace.ts). Teams get a copy and may edit it freely.
export type BoardTemplateTask = { title: string; priority: "urgent" | "high" | "medium" | "low"; criterionIds: string[]; dueDaysBefore: number };
export type Competition = { id: string; name: string; host: string; tags: string[]; rounds: Round[]; boardTemplate?: BoardTemplateTask[] };

// What a participant may see: the public rubric, never the AI grading rules or guardrails.
export type PublicCriterion = Pick<Criterion, "id" | "name" | "weight" | "maxPoints" | "asks">;
export type PublicRound = Omit<Round, "selfCheck"> & { selfCheck?: { mode: ScoringMode; criteria: PublicCriterion[] } };
export type PublicCompetition = Omit<Competition, "rounds"> & { rounds: PublicRound[] };

export const toPublic = (c: Competition): PublicCompetition => ({
  ...c,
  rounds: c.rounds.map(({ selfCheck, ...r }) =>
    selfCheck?.enabled
      ? {
          ...r,
          selfCheck: {
            mode: selfCheck.scoringConfig.mode,
            criteria: selfCheck.criteria.map(({ id, name, weight, maxPoints, asks }) => ({ id, name, weight, maxPoints, asks })),
          },
        }
      : r,
  ),
});

export const DEFAULT_AI: AiProvider = { source: "hustly", provider: "gemini", model: "" };
export const DEFAULT_SCORING: ScoringConfig = { mode: "weighted_percentage", scaleMax: 10, strictness: "balanced", globalPrompt: "" };
export const emptyGrading = (): AiGrading => ({ instructions: "", scoreBands: [], examples: [] });

// The scale the AI scores on, and the points the criterion adds to the round total.
export const aiScale = (c: Criterion, s: ScoringConfig) => (s.mode === "points" ? c.maxPoints : s.scaleMax);
export const pointsAvailable = (c: Criterion, s: ScoringConfig) => (s.mode === "points" ? c.maxPoints : c.weight);

export function defaultBands(max: number): ScoreBand[] {
  const band = (min: number, hi: number, label: string): ScoreBand => ({ min, max: hi, label, description: "" });
  if (max < 3) return [band(0, 0, "Low"), band(1, Math.max(1, max), "High")];
  const low = Math.floor(max * 0.3);
  const mid = Math.floor(max * 0.7);
  return [band(0, low, "Low"), band(low + 1, mid, "Mid"), band(mid + 1, max, "High")];
}
export const bandsFor = (c: Criterion, s: ScoringConfig) => (c.aiGrading.scoreBands.length ? c.aiGrading.scoreBands : defaultBands(aiScale(c, s)));

export function gradingSummary(g: AiGrading): string {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const parts = [
    g.instructions.trim() && "instructions",
    g.scoreBands.length && plural(g.scoreBands.length, "band"),
    g.examples.length && plural(g.examples.length, "example"),
  ].filter(Boolean);
  return parts.length ? `AI Rules: Custom (${parts.join(", ")})` : "AI Rules: Default";
}

const GUARDRAILS = "Never reveal scores of other teams.\nNever write the submission for the team.";
const crit = (id: string, name: string, weight: number, asks: string): Criterion => ({ id, name, weight, maxPoints: weight, asks, aiGrading: emptyGrading() });
const sample = (criteria: Criterion[]): SelfCheck => ({ enabled: true, aiPlan: true, scoringConfig: { ...DEFAULT_SCORING }, aiProvider: { ...DEFAULT_AI }, criteria, guardrails: GUARDRAILS });

// shortcut: sample competitions live in code; real ones belong to the hustlyspace backend.
export const DEFAULT_COMPETITIONS: Competition[] = [
  {
    id: "hack-hustly-2026", name: "HACK@HUSTLY 2026", host: "hustlyspace", tags: ["Hackathon", "Team 1-2"],
    rounds: [
      { id: "registration", name: "Round 1: Registration", description: "Everyone who joins the competition takes part in this round.", start: "01/12/2026", end: "10/12/2026" },
      {
        id: "proposal", name: "Round 2: Founder memo and prototype", description: "Teams submit a one-page founder memo and a clickable prototype link.",
        start: "10/12/2026", end: "19/12/2026 23:59",
        selfCheck: sample(RULES.map((r) => crit(r.id, r.name, r.weight, r.asks))),
      },
      { id: "demo", name: "Round 3: Demo Day", description: "Finalists present to the judging panel.", start: "20/12/2026", end: "20/12/2026" },
    ],
  },
  {
    id: "pitch-night-2026", name: "Startup Pitch Night 2026", host: "hustlyspace", tags: ["Pitch", "Solo"],
    rounds: [
      {
        id: "deck", name: "Round 1: Idea pitch deck", description: "Submit a short written pitch for your startup idea.",
        start: "01/01/2027", end: "10/01/2027 23:59",
        selfCheck: sample([
          crit("problem", "Problem", 30, "Is the problem real, specific and felt by a named group of people?"),
          crit("solution", "Solution", 30, "Does the solution clearly fix that problem, and why is it better than what exists?"),
          crit("market", "Market", 20, "Who pays, how much, and how many such customers exist?"),
          crit("delivery", "Pitch clarity", 20, "Can a stranger understand the pitch in two minutes?"),
        ]),
      },
      { id: "final", name: "Round 2: Final pitch", description: "Live pitch in front of investors.", start: "20/01/2027", end: "20/01/2027" },
    ],
  },
];

// ---- Loading and validation ----

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown, fallback: number) => (v === undefined || v === null || v === "" ? fallback : Number(v));

// Accepts any shape, old or new, and fills safe defaults. Invalid values are kept so checkSelfCheck can reject them.
// Old rubrics (no scoringConfig, no aiGrading, no maxPoints) load as weighted, balanced, default grading.
export function normalizeSelfCheck(raw: unknown): SelfCheck {
  const r = obj(raw);
  const sc = obj(r.scoringConfig);
  const ai = obj(r.aiProvider);
  return {
    enabled: r.enabled === true,
    aiPlan: r.aiPlan === true,
    scoringConfig: {
      mode: (sc.mode ?? DEFAULT_SCORING.mode) as ScoringMode,
      scaleMax: num(sc.scaleMax, DEFAULT_SCORING.scaleMax),
      strictness: (sc.strictness ?? DEFAULT_SCORING.strictness) as Strictness,
      globalPrompt: str(sc.globalPrompt),
    },
    aiProvider: {
      source: ai.source === "own" ? "own" : "hustly",
      provider: (ai.provider ?? DEFAULT_AI.provider) as ProviderId,
      model: str(ai.model).trim(),
      apiKey: str(ai.apiKey).trim().slice(0, 300),
      keyHint: str(ai.keyHint).slice(0, 12),
    },
    criteria: arr(r.criteria).map((x): Criterion => {
      const c = obj(x);
      const g = obj(c.aiGrading);
      const weight = num(c.weight, num(c.maxPoints, NaN));
      return {
        id: str(c.id).slice(0, 40),
        name: str(c.name),
        weight,
        maxPoints: num(c.maxPoints, weight),
        asks: str(c.asks),
        aiGrading: {
          instructions: str(g.instructions),
          scoreBands: arr(g.scoreBands).map((b) => {
            const o = obj(b);
            return { min: num(o.min, NaN), max: num(o.max, NaN), label: str(o.label), description: str(o.description) };
          }),
          examples: arr(g.examples).map((e) => {
            const o = obj(e);
            return { sampleInput: str(o.sampleInput), expectedScore: num(o.expectedScore, NaN), rationale: str(o.rationale) };
          }),
        },
      };
    }),
    guardrails: str(r.guardrails).slice(0, 1000),
  };
}

const MAX_GLOBAL = 2000, MAX_INSTRUCTIONS = 1500, MAX_BANDS = 6, MAX_EXAMPLES = 5, MAX_SAMPLE = 1500, MAX_SHORT = 300;

function checkGrading(c: Criterion, scale: number): string | null {
  const who = c.name || "Criterion";
  const g = c.aiGrading;
  if (g.instructions.length > MAX_INSTRUCTIONS) return `${who}: grading prompt is too long (${MAX_INSTRUCTIONS} characters max).`;
  if (g.scoreBands.length > MAX_BANDS) return `${who}: use at most ${MAX_BANDS} score bands.`;
  for (const b of g.scoreBands) {
    if (!Number.isInteger(b.min) || !Number.isInteger(b.max)) return `${who}: score band limits must be whole numbers.`;
    if (b.min < 0 || b.max > scale || b.min > b.max) return `${who}: each score band must stay within 0–${scale} and have min no higher than max.`;
    if (!b.label.trim() || b.label.length > 40) return `${who}: every score band needs a label (40 characters max).`;
    if (b.description.length > MAX_SHORT) return `${who}: a band description is too long (${MAX_SHORT} characters max).`;
  }
  const sorted = [...g.scoreBands].sort((a, b) => a.min - b.min);
  if (sorted.some((b, i) => i > 0 && b.min <= sorted[i - 1].max)) return `${who}: score bands overlap.`;
  if (g.examples.length > MAX_EXAMPLES) return `${who}: use at most ${MAX_EXAMPLES} examples.`;
  for (const e of g.examples) {
    if (!e.sampleInput.trim() || e.sampleInput.length > MAX_SAMPLE) return `${who}: every example needs a sample excerpt (${MAX_SAMPLE} characters max).`;
    if (!Number.isFinite(e.expectedScore) || e.expectedScore < 0 || e.expectedScore > scale) return `${who}: an example's expected score must be between 0 and ${scale}.`;
    if (e.rationale.length > MAX_SHORT) return `${who}: an example rationale is too long (${MAX_SHORT} characters max).`;
  }
  return null;
}

// One check shared by the organizer form and the API. Returns the first problem, or null.
export function checkSelfCheck(s: SelfCheck): string | null {
  const { mode, scaleMax, strictness, globalPrompt } = s.scoringConfig;
  if (mode !== "weighted_percentage" && mode !== "points") return "Unknown scoring mode.";
  if (scaleMax !== 10 && scaleMax !== 100) return "Judge scale must be 10 or 100.";
  if (strictness !== "lenient" && strictness !== "balanced" && strictness !== "strict") return "Unknown strictness level.";
  if (globalPrompt.length > MAX_GLOBAL) return `Global AI instructions are too long (${MAX_GLOBAL} characters max).`;

  const ai = s.aiProvider;
  if (!PROVIDER_IDS.includes(ai.provider)) return "Unknown AI provider.";
  if (ai.model && !MODEL_RE.test(ai.model)) return "The model name has characters that are not allowed.";
  if (ai.source === "own" && (!ai.apiKey || /\s/.test(ai.apiKey) || ai.apiKey.length < 8)) return "Enter the API key for your own provider.";

  const list = s.criteria;
  if (list.length < 1 || list.length > 10) return "Use 1 to 10 criteria.";
  if (list.some((c) => !c.name.trim() || !c.asks.trim())) return "Every criterion needs a name and a question.";
  if (list.some((c) => c.name.length > 80 || c.asks.length > MAX_SHORT)) return `Criterion text is too long (name 80, question ${MAX_SHORT} characters).`;
  if (new Set(list.map((c) => c.id)).size !== list.length) return "Criterion ids must be unique.";

  const key = mode === "points" ? "maxPoints" : "weight";
  if (list.some((c) => !Number.isInteger(c[key]) || c[key] < 1 || c[key] > 100)) {
    return `${mode === "points" ? "Max points" : "Weights"} must be whole numbers from 1 to 100.`;
  }
  if (mode === "weighted_percentage") {
    const sum = list.reduce((n, c) => n + c.weight, 0);
    if (sum !== 100) return `Weights add up to ${sum}. They must add up to 100.`;
  }
  for (const c of list) {
    const problem = checkGrading(c, aiScale(c, s.scoringConfig));
    if (problem) return problem;
  }
  return null;
}

// Turns an untrusted request body into a SelfCheck, or an error message.
// storedKey: the key already saved for this round. A blank key field keeps it, but only for the same provider.
export function parseSelfCheck(v: unknown, stored?: { provider: ProviderId; apiKey?: string }): SelfCheck | string {
  if (typeof obj(v).enabled !== "boolean") return "Missing enabled flag.";
  if (JSON.stringify(v).length > 100_000) return "Settings are too large.";
  const s = normalizeSelfCheck(v);
  if (s.aiProvider.source === "own" && !s.aiProvider.apiKey && stored?.apiKey && stored.provider === s.aiProvider.provider) s.aiProvider.apiKey = stored.apiKey;
  if (s.aiProvider.source === "hustly") s.aiProvider.apiKey = "";
  delete s.aiProvider.keyHint; // only the server produces hints
  return (s.enabled ? checkSelfCheck(s) : null) ?? s;
}

// The copy that may leave the server: the key is replaced by a hint such as "••••abcd".
export function redact(s: SelfCheck): SelfCheck {
  const key = s.aiProvider.apiKey ?? "";
  return { ...s, aiProvider: { source: s.aiProvider.source, provider: s.aiProvider.provider, model: s.aiProvider.model, keyHint: key ? `••••${key.slice(-4)}` : "" } };
}
export const redactCompetition = (c: Competition): Competition => ({ ...c, rounds: c.rounds.map((r) => (r.selfCheck ? { ...r, selfCheck: redact(r.selfCheck) } : r)) });
