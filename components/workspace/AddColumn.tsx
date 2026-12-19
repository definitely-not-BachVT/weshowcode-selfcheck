"use client";

import { useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { MAX_COLUMN_NAME } from "@/lib/workspace";

// "+ Add another list", at the end of the row of columns.
export default function AddColumn({ onAdd, disabled }: { onAdd: (name: string) => void; disabled: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const close = () => { setOpen(false); setName(""); };
  function submit() {
    const v = name.trim();
    if (!v || disabled) return;
    onAdd(v);
    close();
  }
  return (
    <div className="flex w-[284px] shrink-0 snap-start flex-col gap-2 rounded-2xl border border-dashed border-border-strong p-2">
      {!open ? (
        <Button variant="ghost" className="justify-start" disabled={disabled} onClick={() => setOpen(true)}>{t("+ Add another list", "+ Thêm cột khác")}</Button>
      ) : (
        <>
          <input
            autoFocus value={name} maxLength={MAX_COLUMN_NAME} aria-label={t("List name", "Tên cột")} placeholder={t("Enter a list name. Enter adds, Esc closes.", "Nhập tên cột. Enter để thêm, Esc để đóng.")}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } else if (e.key === "Escape") close(); }}
            className={`w-full ${inputBase}`}
          />
          <div className="flex items-center gap-2">
            <Button onClick={submit} disabled={!name.trim()}>{t("Add list", "Thêm cột")}</Button>
            <Button variant="ghost" onClick={close}>{t("Cancel", "Hủy")}</Button>
          </div>
        </>
      )}
      {disabled && <p className="px-2 text-[13px] font-medium text-muted">{t("A board has at most 8 lists.", "Một bảng có tối đa 8 cột.")}</p>}
    </div>
  );
}
