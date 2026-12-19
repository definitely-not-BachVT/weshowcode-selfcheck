"use client";

import { useState } from "react";
import { Button, inputBase } from "@/components/ui";
import { useT } from "@/lib/i18n";

// Trello-style composer at the foot of a column: type a title, Enter adds it and keeps the box open for the next one, Esc closes.
export default function AddCard({ onAdd, disabled }: { onAdd: (title: string) => void; disabled: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const close = () => { setOpen(false); setTitle(""); };
  function submit() {
    const v = title.trim();
    if (!v || disabled) return;
    onAdd(v);
    setTitle("");
  }

  if (!open) return <Button variant="ghost" className="justify-start" disabled={disabled} onClick={() => setOpen(true)}>{t("+ Add a card", "+ Thêm thẻ")}</Button>;
  return (
    <div className="flex flex-col gap-2">
      <textarea
        autoFocus rows={2} maxLength={120} value={title} aria-label={t("Card title", "Tiêu đề thẻ")} placeholder={t("Enter a title. Enter adds, Esc closes.", "Nhập tiêu đề. Enter để thêm, Esc để đóng.")}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
          else if (e.key === "Escape") close();
        }}
        className={`w-full resize-none ${inputBase}`}
      />
      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={!title.trim() || disabled}>{t("Add card", "Thêm thẻ")}</Button>
        <Button variant="ghost" onClick={close}>{t("Cancel", "Hủy")}</Button>
      </div>
    </div>
  );
}
