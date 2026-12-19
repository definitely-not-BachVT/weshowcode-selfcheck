"use client";

import { useSyncExternalStore } from "react";

// The current time, refreshed every 30 seconds. 0 on the server, so time-based text only appears after the page loads.
export function useNow(): number {
  return useSyncExternalStore(
    (cb) => { const t = setInterval(cb, 30_000); return () => clearInterval(t); },
    () => Math.floor(Date.now() / 30_000) * 30_000,
    () => 0,
  );
}
