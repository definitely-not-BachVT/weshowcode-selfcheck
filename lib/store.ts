import { DEFAULT_COMPETITIONS, type Competition, type SelfCheck } from "./contests";

// shortcut: in memory on this server process, so edits are lost on restart. Swap for the hustlyspace database.
const g = globalThis as unknown as { __competitions?: Competition[] };
const all = () => (g.__competitions ??= structuredClone(DEFAULT_COMPETITIONS));

export const listCompetitions = () => all();
export const getCompetition = (id: string) => all().find((c) => c.id === id);

export function setSelfCheck(competitionId: string, roundId: string, selfCheck: SelfCheck): boolean {
  const round = getCompetition(competitionId)?.rounds.find((r) => r.id === roundId);
  if (!round) return false;
  round.selfCheck = selfCheck;
  return true;
}
