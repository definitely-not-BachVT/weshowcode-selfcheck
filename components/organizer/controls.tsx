"use client";

import type { KeyboardEvent } from "react";
import { inputBase } from "@/components/ui/styles";

export const box = inputBase;
export const field = `w-full ${box}`;
export const lbl = "flex flex-col gap-1 text-[13px] font-medium text-text";

// Red asterisk for required fields. Hidden from screen readers: the inputs carry the meaning.
export const Req = () => <span aria-hidden className="text-bad-text"> *</span>;
export const hint = "text-[13px] font-medium text-text";

export function Switch({ checked, onChange, labelId }: { checked: boolean; onChange: (v: boolean) => void; labelId: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelId} onClick={() => onChange(!checked)} className="inline-flex h-11 shrink-0 items-center">
      <span className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${checked ? "bg-ok" : "bg-border-strong"}`}>
        <span className={`inline-block size-5 rounded-full bg-white shadow-e1 transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </button>
  );
}

// Segmented control: one radio group, arrow keys move between options.
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (options.findIndex((o) => o.value === value) + step + options.length) % options.length;
    onChange(options[next].value);
    e.currentTarget.querySelectorAll("button")[next]?.focus();
  }
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className="inline-flex rounded-full border border-border bg-field p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => onChange(o.value)}
            className={`min-h-10 rounded-full px-4 text-[15px] font-semibold transition-colors ${on ? "bg-ok-bg text-ok-text" : "text-text hover:text-foreground"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function RemoveButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button" aria-label={label} onClick={onClick} disabled={disabled}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text transition-colors hover:bg-inset hover:text-bad-text disabled:cursor-not-allowed disabled:opacity-40"
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5" />
      </svg>
    </button>
  );
}

// A number input that reports NaN while empty, so the form can show "must be a whole number" instead of a stale value.
export const numValue = (n: number) => (Number.isNaN(n) ? "" : n);
