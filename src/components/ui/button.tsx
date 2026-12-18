import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-brand text-on-brand hover:opacity-90",
  secondary: "bg-secondary text-content hover:opacity-90",
  quiet: "bg-transparent text-brand hover:bg-secondary",
  google: "border border-google-line bg-google-surface text-google-content hover:bg-google-hover",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-control items-center justify-center gap-2 rounded-action px-4 py-3 font-body text-body font-medium transition-opacity motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
