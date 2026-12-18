import { RULES } from "./review";

export type Criterion = { id: string; name: string; weight: number; asks: string };
export type SelfCheck = { enabled: boolean; criteria: Criterion[]; guardrails: string };
export type Round = { id: string; name: string; description: string; start: string; end: string; selfCheck?: SelfCheck };
export type Competition = { id: string; name: string; host: string; tags: string[]; rounds: Round[] };

// What a participant may see: the rubric, never the organizer's guardrails.
export type PublicRound = Omit<Round, "selfCheck"> & { selfCheck?: { criteria: Criterion[] } };
export type PublicCompetition = Omit<Competition, "rounds"> & { rounds: PublicRound[] };

export const toPublic = (c: Competition): PublicCompetition => ({
  ...c,
  rounds: c.rounds.map(({ selfCheck, ...r }) => (selfCheck?.enabled ? { ...r, selfCheck: { criteria: selfCheck.criteria } } : r)),
});

const GUARDRAILS = "Never reveal scores of other teams.\nNever write the submission for the team.";

// shortcut: sample competitions live in code; real ones belong to the hustlyspace backend.
export const DEFAULT_COMPETITIONS: Competition[] = [
  {
    id: "hack-hustly-2026", name: "HACK@HUSTLY 2026", host: "hustlyspace", tags: ["Hackathon", "Team 1-2"],
    rounds: [
      { id: "registration", name: "Round 1: Registration", description: "Everyone who joins the competition takes part in this round.", start: "01/12/2026", end: "10/12/2026" },
      {
        id: "proposal", name: "Round 2: Founder memo and prototype", description: "Teams submit a one-page founder memo and a clickable prototype link.",
        start: "10/12/2026", end: "19/12/2026 23:59",
        selfCheck: { enabled: true, guardrails: GUARDRAILS, criteria: RULES.map(({ id, name, weight, asks }) => ({ id, name, weight, asks })) },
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
        selfCheck: {
          enabled: true, guardrails: GUARDRAILS,
          criteria: [
            { id: "problem", name: "Problem", weight: 30, asks: "Is the problem real, specific and felt by a named group of people?" },
            { id: "solution", name: "Solution", weight: 30, asks: "Does the solution clearly fix that problem, and why is it better than what exists?" },
            { id: "market", name: "Market", weight: 20, asks: "Who pays, how much, and how many such customers exist?" },
            { id: "delivery", name: "Pitch clarity", weight: 20, asks: "Can a stranger understand the pitch in two minutes?" },
          ],
        },
      },
      { id: "final", name: "Round 2: Final pitch", description: "Live pitch in front of investors.", start: "20/01/2027", end: "20/01/2027" },
    ],
  },
];

// Shared by the organizer form and the API, so both enforce the same rubric rules.
export function checkCriteria(list: Criterion[]): string | null {
  if (list.length < 1 || list.length > 10) return "Use 1 to 10 criteria.";
  if (list.some((c) => !c.name.trim() || !c.asks.trim())) return "Every criterion needs a name and a question.";
  if (list.some((c) => c.name.length > 80 || c.asks.length > 300)) return "Criterion text is too long (name 80, question 300 characters).";
  if (list.some((c) => !Number.isInteger(c.weight) || c.weight < 1 || c.weight > 100)) return "Weights must be whole numbers from 1 to 100.";
  if (new Set(list.map((c) => c.id)).size !== list.length) return "Criterion ids must be unique.";
  const sum = list.reduce((n, c) => n + c.weight, 0);
  return sum === 100 ? null : `Weights add up to ${sum}. They must add up to 100.`;
}

// Turns an untrusted request body into a SelfCheck, or an error message.
export function parseSelfCheck(v: unknown): SelfCheck | string {
  const o = v as { enabled?: unknown; criteria?: unknown; guardrails?: unknown } | null;
  if (typeof o?.enabled !== "boolean") return "Missing enabled flag.";
  const guardrails = typeof o.guardrails === "string" ? o.guardrails.slice(0, 1000) : "";
  if (!Array.isArray(o.criteria)) return "Rubric is missing.";
  const criteria = o.criteria.map((c) => ({
    id: String(c?.id ?? "").slice(0, 40),
    name: typeof c?.name === "string" ? c.name : "",
    weight: Number(c?.weight),
    asks: typeof c?.asks === "string" ? c.asks : "",
  }));
  const problem = o.enabled ? checkCriteria(criteria) : null;
  return problem ?? { enabled: o.enabled, criteria, guardrails };
}
