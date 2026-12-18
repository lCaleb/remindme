import type { HTMLAttributes } from "react";

const variants = {
  hero: "overflow-hidden bg-panel-glow p-screen motion-safe:animate-panel-enter",
  content: "bg-panel-soft p-screen",
  list: "bg-surface p-screen",
};

export function Panel({
  className = "",
  variant = "hero",
  ...props
}: HTMLAttributes<HTMLElement> & { variant?: keyof typeof variants }) {
  return (
    <section
      className={`relative min-w-0 rounded-panel ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
