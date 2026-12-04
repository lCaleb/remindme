import type { HTMLAttributes } from "react";

export function Panel({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`relative overflow-hidden rounded-panel bg-panel-glow p-screen motion-safe:animate-panel-enter ${className}`}
      {...props}
    />
  );
}
