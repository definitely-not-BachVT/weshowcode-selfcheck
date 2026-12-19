"use client";

import { useSyncExternalStore } from "react";

const EVT = "local-store";
export function setLocal(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode: the value just is not remembered */ }
  window.dispatchEvent(new Event(EVT));
}

export const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener(EVT, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVT, cb); }; };

// A localStorage value as render state: null on the server and while unknown, so there is no hydration mismatch.
export function useLocal(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => { try { return localStorage.getItem(key); } catch { return null; } },
    () => null,
  );
}
