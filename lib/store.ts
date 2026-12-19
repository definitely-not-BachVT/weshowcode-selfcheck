import { DEFAULT_COMPETITIONS, normalizeSelfCheck, type BoardTemplateTask, type Competition, type SelfCheck } from "./contests";
import { kv, kvEnabled } from "./kv";

// Redis when configured (needed on serverless), else process memory. Redis holds the whole list under one key once an organizer first edits;
// until then the defaults in code are served. shortcut: later changes to the code defaults do not reach an already-edited list.
const g = globalThis as unknown as { __competitions?: Competition[] };
const KEY = "competitions";
// Normalizing on load keeps older-shaped rubrics (no scoringConfig or aiGrading) working.
const normalize = (cs: Competition[]): Competition[] =>
  cs.map((c) => ({ ...c, rounds: c.rounds.map((r) => (r.selfCheck ? { ...r, selfCheck: normalizeSelfCheck(r.selfCheck) } : r)) }));
const defaults = () => normalize(structuredClone(DEFAULT_COMPETITIONS));

async function all(): Promise<Competition[]> {
  if (!kvEnabled()) return (g.__competitions ??= defaults());
  const raw = await kv("GET", KEY);
  return typeof raw === "string" ? normalize(JSON.parse(raw) as Competition[]) : defaults();
}

// Reads the list, applies the change, and saves it. shortcut: last write wins if two organizers save at the same instant.
async function mutate(change: (cs: Competition[]) => boolean): Promise<boolean> {
  const cs = await all();
  if (!change(cs)) return false;
  if (kvEnabled()) await kv("SET", KEY, JSON.stringify(cs));
  return true;
}

export const listCompetitions = all;
export const getCompetition = async (id: string) => (await all()).find((c) => c.id === id);

export const setSelfCheck = (competitionId: string, roundId: string, selfCheck: SelfCheck) =>
  mutate((cs) => {
    const round = cs.find((c) => c.id === competitionId)?.rounds.find((r) => r.id === roundId);
    if (round) round.selfCheck = selfCheck;
    return Boolean(round);
  });

export const setBoardTemplate = (competitionId: string, tasks: BoardTemplateTask[]) =>
  mutate((cs) => {
    const c = cs.find((x) => x.id === competitionId);
    if (!c) return false;
    if (tasks.length) c.boardTemplate = tasks; else delete c.boardTemplate;
    return true;
  });

export const getSelfCheck = async (competitionId: string, roundId: string) => (await getCompetition(competitionId))?.rounds.find((r) => r.id === roundId)?.selfCheck;
