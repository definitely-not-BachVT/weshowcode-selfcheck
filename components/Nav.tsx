"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import { setLang, useLang, useT, type Lang } from "@/lib/i18n";

const PARTICIPANT = [
  { href: "/competitions", en: "Competitions", vi: "Cuộc thi" },
  { href: "/workspace", en: "My boards", vi: "Bảng của tôi" },
];
const ORGANIZER = [
  { href: "/organizer", en: "Settings", vi: "Cài đặt" },
  { href: "/organizer/stats", en: "Stats", vi: "Thống kê" },
  { href: "/competitions", en: "Participant site", vi: "Trang thí sinh" },
];
const LANGS: Lang[] = ["en", "vi"];

// usePathname must sit under Suspense; until it is known the header shows the participant links.
function WithPath() {
  const path = usePathname();
  return <NavView organizer={path === "/organizer" || path.startsWith("/organizer/")} />;
}
export default function Nav() {
  return <Suspense fallback={<NavView organizer={false} />}><WithPath /></Suspense>;
}

function NavView({ organizer }: { organizer: boolean }) {
  const t = useT();
  const lang = useLang();
  const links = organizer ? ORGANIZER : PARTICIPANT;
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <nav className="mx-auto flex min-h-[76px] max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3">
      <Link href={organizer ? "/organizer" : "/competitions"} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-lg font-bold">
        Hustlyspace Reviewer
        {organizer && <span className="rounded-full border border-border-strong px-2 py-0.5 font-sans text-[13px] font-semibold text-text">{t("Organizer area", "Khu ban tổ chức")}</span>}
      </Link>
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px] font-medium text-text">
        {links.map((n) => (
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
