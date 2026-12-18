import type { ReactNode } from "react";

export type Tone = "neutral" | "blue" | "success" | "warning" | "danger";

const BADGE: Record<Tone, string> = {
  neutral: "bg-white border border-slate-200 text-slate-600",
  blue: "bg-blue-50 text-blue-700",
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
