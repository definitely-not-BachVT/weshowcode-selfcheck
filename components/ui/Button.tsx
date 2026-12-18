import type { ButtonHTMLAttributes } from "react";

const BTN = {
  primary: "bg-blue-600 text-white hover:bg-blue-700",
  secondary: "bg-white border border-slate-200 text-navy-900 hover:bg-soft",
  ghost: "text-navy-700 hover:bg-blue-50",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BTN;
  size?: "M" | "L";
};

export function Button({ variant = "primary", size = "M", className = "", ...rest }: ButtonProps) {
  const pad = size === "L" ? "px-8 py-4" : "px-6 py-3";
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-lg text-[15px] font-semibold leading-5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${pad} ${BTN[variant]} ${className}`}
    />
  );
}
