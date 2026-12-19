import { DEFAULT_COMPETITIONS, normalizeSelfCheck, type BoardTemplateTask, type Competition, type SelfCheck } from "./contests";

// shortcut: in memory on this server process, so edits are lost on restart. Swap for the hustlyspace database.
const g = globalThis as unknown as { __competitions?: Competition[] };
// Normalizing on load keeps older-shaped rubrics (no scoringConfig or aiGrading) working.
const load = (): Competition[] =>
  structuredClone(DEFAULT_COMPETITIONS).map((c) => ({ ...c, rounds: c.rounds.map((r) => (r.selfCheck ? { ...r, selfCheck: normalizeSelfCheck(r.selfCheck) } : r)) }));
const all = () => (g.__competitions ??= load());

export const listCompetitions = () => all();
export const getCompetition = (id: string) => all().find((c) => c.id === id);

export function setSelfCheck(competitionId: string, roundId: string, selfCheck: SelfCheck): boolean {
  const round = getCompetition(competitionId)?.rounds.find((r) => r.id === roundId);
  if (!round) return false;
  round.selfCheck = selfCheck;
  return true;
}

export function setBoardTemplate(competitionId: string, tasks: BoardTemplateTask[]): boolean {
  const c = getCompetition(competitionId);
  if (!c) return false;
  if (tasks.length) c.boardTemplate = tasks; else delete c.boardTemplate;
  return true;
}

export const getSelfCheck = (competitionId: string, roundId: string) => getCompetition(competitionId)?.rounds.find((r) => r.id === roundId)?.selfCheck;
