"use client";

import Link from "next/link";
import { useEffect } from "react";
import { setLang, useLang, useT, type Lang } from "@/lib/i18n";

const NAV = [
  { href: "/competitions", en: "Competitions", vi: "Cuộc thi" },
  { href: "/organizer", en: "Organizer", vi: "Ban tổ chức" },
  { href: "/dashboard", en: "Dashboard", vi: "Thống kê" },
  { href: "/workspace", en: "Workspace", vi: "Không gian làm việc" },
];
const LANGS: Lang[] = ["en", "vi"];

export default function Nav() {
  const t = useT();
  const lang = useLang();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <nav className="mx-auto flex min-h-[76px] max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3">
      <Link href="/competitions" className="inline-flex min-h-11 items-center whitespace-nowrap font-display text-lg font-bold">
        Hustlyspace Reviewer
      </Link>
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px] font-medium text-text">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="inline-flex min-h-11 items-center hover:text-foreground">{t(n.en, n.vi)}</Link>
          </li>
        ))}
        <li>
          <div role="group" aria-label={t("Language", "Ngôn ngữ")} className="inline-flex rounded-full border border-border bg-field p-1">
            {LANGS.map((l) => (
              <button
                key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}
                className={`min-h-9 min-w-11 rounded-full px-3 text-[13px] font-semibold ${lang === l ? "bg-ok-bg text-ok-text" : "text-text hover:text-foreground"}`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </li>
      </ul>
    </nav>
  );
}
