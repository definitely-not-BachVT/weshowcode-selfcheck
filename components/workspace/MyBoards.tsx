"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { lbl, RemoveButton } from "@/components/organizer/controls";
import { useT } from "@/lib/i18n";
import { boardIdFrom, forgetBoard, useHydrated, useMyBoards } from "@/lib/myBoards";
import type { RoundOption } from "./CreateBoard";

// Boards opened or created on this device. A board link is the only key to a board, so this list (and the paste box) is how a team gets back in.
export default function MyBoards({ rounds }: { rounds: RoundOption[] }) {
  const t = useT();
  const router = useRouter();
  const ready = useHydrated();
  const boards = useMyBoards();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  if (!ready) return <div className="min-h-[120px]" />;

  const where = (compId: string, roundId: string) => {
    const r = rounds.find((x) => x.competitionId === compId && x.roundId === roundId);
    return r ? `${r.competitionName} · ${r.roundName}` : "";
  };
  function open(e: React.FormEvent) {
    e.preventDefault();
    const id = boardIdFrom(link);
    if (!id) return setError(t("Paste the full board link your team shared.", "Hãy dán đầy đủ liên kết bảng mà nhóm bạn đã chia sẻ."));
    router.push(`/workspace/${id}`);
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      {boards.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6">
          <p className="text-base leading-6 text-text">{t("No boards on this device yet. Open a competition and create your team's board from its round.", "Chưa có bảng nào trên thiết bị này. Hãy mở một cuộc thi và tạo bảng cho đội từ vòng thi.")}</p>
          <div><Link href="/competitions" className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-fg hover:bg-primary-hover">{t("Browse competitions", "Xem các cuộc thi")}</Link></div>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {boards.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
              <div className="mr-auto min-w-0">
                <p className="text-base font-medium leading-6">{b.teamName}</p>
                <p className="text-[13px] font-medium leading-[18px] text-muted">{where(b.competitionId, b.roundId)}</p>
              </div>
              <Link href={`/workspace/${b.id}`} className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong px-6 text-[15px] font-semibold hover:bg-inset">{t("Open board", "Mở bảng")}</Link>
              <RemoveButton label={t(`Remove ${b.teamName} from this list`, `Bỏ ${b.teamName} khỏi danh sách`)} onClick={() => forgetBoard(b.id)} />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={open} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4">
        <label className={lbl}>
          {t("Got a board link from a teammate?", "Có liên kết bảng từ đồng đội?")}
          <input value={link} onChange={(e) => { setLink(e.target.value); setError(""); }} inputMode="url" placeholder="https://" className={`w-full ${inputBase}`} aria-invalid={!!error} />
        </label>
        {error && <p role="alert" className="text-[13px] font-medium text-bad-text">{error}</p>}
        <div><Button type="submit" variant="secondary" disabled={!link.trim()}>{t("Open board", "Mở bảng")}</Button></div>
      </form>
      <p className="text-[13px] font-medium text-muted">{t("This list is kept in this browser only. Removing a board here does not delete it, and clearing browser data loses the list, so keep your board link.", "Danh sách này chỉ lưu trong trình duyệt này. Bỏ một bảng ở đây không xóa bảng, và xóa dữ liệu trình duyệt sẽ mất danh sách, nên hãy giữ liên kết bảng.")}</p>
    </div>
  );
}
