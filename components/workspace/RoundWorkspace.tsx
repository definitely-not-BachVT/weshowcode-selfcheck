"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Overline } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useHydrated, useMyBoards } from "@/lib/myBoards";
import CreateBoard, { type RoundOption } from "./CreateBoard";

// The team's board for one round, found on this device, or a way to start one. No detour through /workspace.
export default function RoundWorkspace({ round }: { round: RoundOption }) {
  const t = useT();
  const ready = useHydrated();
  const mine = useMyBoards().filter((b) => b.competitionId === round.competitionId && b.roundId === round.roundId);
  const [creating, setCreating] = useState(false);
  if (!ready) return <div className="min-h-[88px]" />; // keeps the layout still until the saved boards are known

  return (
    <section aria-label={t("Your team's Workspace", "Workspace của đội bạn")} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <Overline>{t("Your team's Workspace", "Workspace của đội bạn")}</Overline>
      {mine.map((b) => (
        <div key={b.id} className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-base font-medium">{b.teamName}</p>
          <Link href={`/workspace/${b.id}`} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-fg hover:bg-primary-hover">{t("Open board", "Mở bảng")}</Link>
        </div>
      ))}
      {creating ? (
        <>
          <CreateBoard rounds={[round]} />
          <div><Button variant="ghost" onClick={() => setCreating(false)}>{t("Cancel", "Hủy")}</Button></div>
        </>
      ) : (
        <div><Button variant={mine.length ? "ghost" : "primary"} onClick={() => setCreating(true)}>{mine.length ? t("+ Create another board", "+ Tạo bảng khác") : t("Create your team's board", "Tạo bảng cho đội của bạn")}</Button></div>
      )}
    </section>
  );
}
