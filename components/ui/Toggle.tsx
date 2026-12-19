import type { ButtonHTMLAttributes } from "react";

// A filter on or off. Green when on, like every active state.
export function Toggle({ pressed, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean }) {
  return (
    <button
      type="button" aria-pressed={pressed} {...rest}
      className={`press min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${pressed ? "border-ok bg-ok-bg text-ok-text" : "border-border-strong text-foreground hover:bg-inset"} ${className}`}
    />
  );
}
