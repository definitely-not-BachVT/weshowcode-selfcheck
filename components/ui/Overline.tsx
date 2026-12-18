import type { ReactNode } from "react";

export const Overline = ({ children }: { children: ReactNode }) => (
  <p className="text-xs font-semibold uppercase leading-4 tracking-[0.08em] text-slate-400">{children}</p>
);
