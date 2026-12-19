import type { Tone } from "./Badge";

export type Status = "strong" | "gap" | "weak";

export const STATUS_VI: Record<Status, string> = { strong: "Mạnh", gap: "Thiếu bằng chứng", weak: "Yếu" };

export const STATUS = {
  strong: { tone: "success", label: "Strong", dot: "/icons/dot-success.svg", bar: "bg-ok" },
  gap: { tone: "warning", label: "Missing evidence", dot: "/icons/dot-warning.svg", bar: "bg-warn" },
  weak: { tone: "danger", label: "Weak", dot: "/icons/dot-danger.svg", bar: "bg-bad" },
} as const satisfies Record<Status, { tone: Tone; label: string; dot: string; bar: string }>;
