"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

export default function Footer() {
  const t = useT();
  return (
    <footer className="mx-auto max-w-[1200px] px-6 pb-10">
      <Link href="/organizer" className="inline-flex min-h-11 items-center text-[13px] font-medium text-muted hover:text-foreground hover:underline">{t("For competition organizers", "Dành cho ban tổ chức cuộc thi")}</Link>
    </footer>
  );
}
