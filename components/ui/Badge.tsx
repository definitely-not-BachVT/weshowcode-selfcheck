import type { ReactNode } from "react";

export type Tone = "neutral" | "blue" | "success" | "warning" | "danger";

const BADGE: Record<Tone, string> = {
  neutral: "border border-border bg-inset text-text",
  blue: "bg-blue-tint text-link",
  success: "bg-ok-bg text-ok-text",
  warning: "bg-warn-bg text-warn-text",
  danger: "bg-bad-bg text-bad-text",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-medium leading-[18px] ${BADGE[tone]}`}
    >
      {children}
    </span>
  );
}
