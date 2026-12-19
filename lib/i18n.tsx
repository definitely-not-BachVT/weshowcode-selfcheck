"use client";

import { useSyncExternalStore } from "react";
import { setLocal, subscribe } from "./useLocal";

export type Lang = "en" | "vi";
const KEY = "lang";

// A saved choice wins; otherwise the browser language decides. Anything else is English.
export const detect = (saved: string | null, browser: string): Lang =>
  saved === "en" || saved === "vi" ? saved : browser.toLowerCase().startsWith("vi") ? "vi" : "en";

// The server and the first client render are English, so hydration matches; the saved language applies right after.
export const useLang = (): Lang =>
  useSyncExternalStore(
    subscribe,
    () => { let saved: string | null = null; try { saved = localStorage.getItem(KEY); } catch { /* private mode */ } return detect(saved, navigator.language ?? ""); },
    () => "en",
  );
export const setLang = (l: Lang) => setLocal(KEY, l);

// t("English", "Tiếng Việt"): the text sits next to its translation, so a string can never be missing one.
export function useT() {
  const lang = useLang();
  return (en: string, vi: string) => (lang === "vi" ? vi : en);
}

// For server components, which cannot call hooks.
export function T({ en, vi }: { en: string; vi: string }) {
  return <>{useT()(en, vi)}</>;
}
