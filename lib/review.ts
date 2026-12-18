import type { Status } from "@/components/ui";
import type { Criterion, ScoringMode, SelfCheck } from "./contests";

export type Finding = { kind: "found" | "missing"; text: string };
export type CriterionResult = {
  id: string;
  name: string;
  weight: number; // points this criterion can add to the total: a percentage in weighted mode, max points in points mode
  score: number;
  status: Status;
  asks: string;
  findings: Finding[];
  fix?: { text: string; pts: number };
};
export type Review = { total: number; criteria: CriterionResult[]; mode: ScoringMode; source: "gemini" | "simulated" };

type Check = { re: RegExp; found: string; missing: string; fix: string };
type Rule = { id: string; name: string; weight: number; asks: string; checks: Check[] };

// Public rubric (sample data). The organizer pastes this in /organizer.
export const RULES: Rule[] = [
  {
    id: "practicality", name: "Practicality", weight: 25,
    asks: "Could this be built in 1–3 months, and are cost, data and operations realistic?",
    checks: [
      { re: /(month|week|sprint|timeline)/i, found: "Build timeline stated", missing: "No build timeline", fix: "State what ships in months 1, 2 and 3." },
      { re: /(cost|\$|usd|budget|per 1,?000)/i, found: "AI cost addressed", missing: "No monthly AI cost estimate per 1,000 reviews", fix: "Add a monthly AI cost estimate and say who runs the review queue." },
      { re: /(public data|synthetic|fake data|no real user)/i, found: "Data source is public or synthetic", missing: "Data source not stated", fix: "Say which data is public or synthetic." },
    ],
  },
  {
    id: "insight", name: "Insight", weight: 20,
    asks: "Does the team see something real about the live product?",
    checks: [
      { re: /(interview|talked to|surveyed|users? (said|told))/i, found: "User evidence cited", missing: "No answer to who you asked, or what they said", fix: "Name 3–5 users you spoke to and one thing they said." },
      { re: /(categories|filter|matching|timeline|bug|gap|mismatch)/i, found: "Specific product observation", missing: "No specific drop-off in the live product", fix: "Point at one concrete flaw in the live product." },
      { re: /\b\d{1,6}\s*(users|people|organi[sz]ers|contests?|teams)/i, found: "Backed by a number", missing: "Insight is stated as opinion, not observed behaviour", fix: "Add one number you observed." },
    ],
  },
  {
    id: "vision", name: "Vision", weight: 20,
    asks: "If built for real, could the product grow and earn?",
    checks: [
      { re: /(organi[sz]er|participants|audience|segment)/i, found: "Target user group named", missing: "A clear user group is missing", fix: "Name the paying user group." },
      { re: /(pricing|revenue|mrr|paid|fee|subscription)/i, found: "Revenue path described", missing: "No answer to who pays, and why", fix: "Name the paying customer and outline a 6-month path." },
      { re: /(roadmap|6[- ]month|phase|expand|next)/i, found: "Roadmap outlined", missing: "A 6-month roadmap is missing", fix: "Add a 6-month roadmap in three lines." },
    ],
  },
  {
    id: "creativity", name: "Creativity", weight: 15,
    asks: "Is the approach fresh rather than a chatbot added on top?",
    checks: [
      { re: /(self-check|gate|score|rubric)/i, found: "AI is built into the workflow", missing: "AI looks like an add-on", fix: "Show where AI changes the workflow, not a chat window." },
      { re: /(instead of|rather than|unlike|not a chatbot)/i, found: "Contrasts with the obvious approach", missing: "No contrast with the obvious approach", fix: "Say why you did not build a chatbot." },
    ],
  },
  {
    id: "product", name: "Product understanding", weight: 10,
    asks: "Does the memo reflect how hustlyspace really works?",
    checks: [
      { re: /(hustly|organi[sz]er|rounds?|deadline)/i, found: "Uses hustlyspace's own concepts", missing: "Product concepts not used", fix: "Use real terms: rounds, listing, teams." },
      { re: /(flow|submission|listing|form)/i, found: "Maps to an existing flow", missing: "No link to an existing flow", fix: "Say which existing screen this plugs into." },
    ],
  },
  {
    id: "prototype", name: "Prototype & AI", weight: 10,
    asks: "Does a clickable prototype show AI doing real work?",
    checks: [
      { re: /(prototype|demo|click)/i, found: "Prototype mentioned", missing: "No prototype described", fix: "Describe the click path in one line." },
      { re: /(gemini|llm|model|guardrail)/i, found: "AI approach described", missing: "AI approach not described", fix: "Name the model and the guardrails." },
      { re: /(human|advisory|override|official judges)/i, found: "Human stays in charge", missing: "Role of human judges unclear", fix: "State that official judges decide." },
    ],
  },
];

const clip = (s: string) => (s.length > 90 ? `${s.slice(0, 87)}…` : s);

// The keyword checks only exist for the sample rubric's criteria, scored by weight.
export const canSimulate = (s: SelfCheck) => s.scoringConfig.mode === "weighted_percentage" && s.criteria.every((c) => RULES.some((r) => r.id === c.id));

// Simulated review: keyword checks stand in for the AI call. Names, weights and questions come from the contest config.
export function reviewDraft(draft: string, custom?: Criterion[]): Review {
  const sentences = draft.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const rules = custom ? custom.map((c) => ({ ...RULES.find((r) => r.id === c.id)!, ...c })) : RULES;
  const criteria = rules.map((r): CriterionResult => {
    const findings: Finding[] = [];
    let hits = 0;
    let fix: CriterionResult["fix"];
    for (const c of r.checks) {
      const quote = sentences.find((s) => c.re.test(s));
      if (quote) {
        hits++;
        findings.push({ kind: "found", text: `${c.found}: “${clip(quote)}”` });
      } else {
        findings.push({ kind: "missing", text: c.missing });
        fix ??= { text: c.fix, pts: Math.max(1, Math.round((r.weight * 0.65) / r.checks.length)) };
      }
    }
    const ratio = 0.35 + (0.65 * hits) / r.checks.length;
    const status: Status = ratio >= 0.8 ? "strong" : ratio >= 0.5 ? "gap" : "weak";
    return { id: r.id, name: r.name, weight: r.weight, score: Math.round(r.weight * ratio), status, asks: r.asks, findings, fix };
  });
  return { total: criteria.reduce((n, c) => n + c.score, 0), criteria, mode: "weighted_percentage", source: "simulated" };
}
