import type { ButtonHTMLAttributes } from "react";

const BTN = {
  primary: "bg-primary text-primary-fg shadow-glow hover:bg-primary-hover",
  secondary: "border border-border-strong bg-transparent text-foreground hover:bg-inset",
  ghost: "text-text hover:bg-inset hover:text-foreground",
  // add-new areas: dashed outline, as an invitation rather than an action
  dashed: "border border-dashed border-border-strong bg-transparent text-text hover:bg-inset hover:text-foreground",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BTN;
  size?: "M" | "L";
};

export function Button({ variant = "primary", size = "M", className = "", ...rest }: ButtonProps) {
  const pad = size === "L" ? "px-8 py-4" : "px-6 py-3";
  return (
    <button
      type="button" // inside a <form> a bare button would submit it; submit buttons say so
      {...rest}
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-[15px] font-semibold leading-5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${pad} ${BTN[variant]} ${className}`}
    />
  );
}
