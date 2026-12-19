"use client";

import { useEffect, useRef, useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { lbl } from "@/components/organizer/controls";
import { useLang, useT } from "@/lib/i18n";
import { MAX_COLUMN_NAME, type Column } from "@/lib/workspace";
import { columnName } from "@/lib/workspaceView";

const field = `w-full ${inputBase}`;

// Settings of one column: name, whether it holds finished work, its place in the row, and deleting it (its cards move to another column).
export default function ColumnDialog({
  column, index, columns, cardCount, onSave, onShift, onDelete, onClose,
}: { column: Column; index: number; columns: Column[]; cardCount: number; onSave: (name: string, done: boolean) => void; onShift: (dir: -1 | 1) => void; onDelete: (moveTo: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT(), vi = useLang() === "vi";
  const isDefault = ["todo", "doing", "review", "done"].includes(column.id);
  const [name, setName] = useState(column.name ?? "");
  const [done, setDone] = useState(!!column.done);
  const others = columns.filter((c) => c.id !== column.id);
  const [moveTo, setMoveTo] = useState(others[0]?.id ?? "");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { ref.current?.showModal(); }, []);
  function save() {
    if (!name.trim() && !isDefault) return setError(t("Give the list a name.", "Hãy đặt tên cho cột."));
    onSave(name.trim(), done);
  }

  return (
    <dialog
      ref={ref} onClose={() => setTimeout(onClose, 160)} aria-labelledby="col-dialog-title"
      className="dlg m-auto max-h-[90vh] w-[min(440px,calc(100vw-32px))] overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-foreground backdrop:bg-black/60"
    >
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
        <h2 id="col-dialog-title" className="font-display text-xl font-bold">{t("List settings", "Cài đặt cột")}</h2>
        <label className={lbl}>
          {t("Name", "Tên")}
          <input
            autoFocus value={name} maxLength={MAX_COLUMN_NAME} onChange={(e) => { setName(e.target.value); setError(""); }}
            placeholder={isDefault ? columnName({ id: column.id }, vi) : ""} aria-invalid={!!error} aria-describedby={error ? "col-name-error" : undefined} className={field}
          />
          {error && <span id="col-name-error" role="alert" className="text-bad-text">{error}</span>}
        </label>
        <label className="flex items-start gap-3 text-[15px] font-medium">
          <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ok)]" />
          <span>
            {t("This list holds finished work", "Cột này chứa việc đã hoàn thành")}
            <span className="block text-[13px] font-medium text-muted">{t("Cards here are never overdue and do not count as open work.", "Thẻ ở đây không bao giờ quá hạn và không tính là việc đang mở.")}</span>
          </span>
        </label>
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-text">{t("Position", "Vị trí")} {index + 1} / {columns.length}</p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => onShift(-1)}>{t("← Move left", "← Dời sang trái")}</Button>
            <Button variant="secondary" disabled={index === columns.length - 1} onClick={() => onShift(1)}>{t("Move right →", "Dời sang phải →")}</Button>
          </div>
        </div>

        {others.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <label className={lbl}>
              {cardCount > 0 ? t(`If you delete this list, move its ${cardCount} cards to`, `Nếu xóa cột này, chuyển ${cardCount} thẻ của nó sang`) : t("Delete this list", "Xóa cột này")}
              {cardCount > 0 && <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className={field}>{others.map((c) => <option key={c.id} value={c.id}>{columnName(c, vi)}</option>)}</select>}
            </label>
            <div><Button variant="ghost" className={confirm ? "text-bad-text" : ""} onClick={() => (confirm ? onDelete(moveTo) : setConfirm(true))}>{confirm ? t("Yes, delete this list", "Có, xóa cột này") : t("Delete list", "Xóa cột")}</Button></div>
          </div>
        )}
        {others.length === 0 && <p className="border-t border-border pt-4 text-[13px] font-medium text-muted">{t("The last list cannot be deleted.", "Không thể xóa cột cuối cùng.")}</p>}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <Button variant="secondary" onClick={() => ref.current?.close()}>{t("Cancel", "Hủy")}</Button>
          <Button type="submit">{t("Save list", "Lưu cột")}</Button>
        </div>
      </form>
    </dialog>
  );
}
