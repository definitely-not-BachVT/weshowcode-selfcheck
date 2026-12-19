"use client";

import { useMemo, useSyncExternalStore } from "react";
import { setLocal, useLocal } from "./useLocal";

// The boards this browser has opened or created. A board link is its only key, so this list is how a team finds it again.
export type MyBoard = { id: string; competitionId: string; roundId: string; teamName: string };
const KEY = "my-boards", MAX = 20;
const isStr = (v: unknown): v is string => typeof v === "string";

export function parseBoards(raw: string | null): MyBoard[] {
  try {
    const a = JSON.parse(raw ?? "[]");
    return Array.isArray(a) ? a.filter((b) => b && isStr(b.id) && isStr(b.competitionId) && isStr(b.roundId) && isStr(b.teamName)) : [];
  } catch { return []; }
}
const read = () => { try { return parseBoards(localStorage.getItem(KEY)); } catch { return []; } };

export const useMyBoards = (): MyBoard[] => { const raw = useLocal(KEY); return useMemo(() => parseBoards(raw), [raw]); };
// false on the server and during hydration, so a page can wait for the saved list instead of flashing the empty state.
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);

// Newest first; the same board is never listed twice.
export const rememberBoard = (b: MyBoard) => setLocal(KEY, JSON.stringify([b, ...read().filter((x) => x.id !== b.id)].slice(0, MAX)));
export const forgetBoard = (id: string) => setLocal(KEY, JSON.stringify(read().filter((x) => x.id !== id)));

// Accepts a pasted board link or the bare id.
export const boardIdFrom = (v: string) => v.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0].toLowerCase() ?? null;
