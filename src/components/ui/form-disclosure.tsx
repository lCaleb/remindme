"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Para pantallas de administración; las altas directas muestran su formulario sin este contenedor. */
export function FormDisclosure({
  open,
  onOpenChange,
  title,
  children,
  focusKey,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  focusKey?: string;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  const previous = useRef(false);
  useEffect(() => {
    if (open) {
      const selector = window.matchMedia("(pointer: coarse)").matches
        ? "summary"
        : "input:not([disabled])";
      root.current
        ?.querySelector<HTMLElement>(selector)
        ?.focus({ preventScroll: true });
    } else if (previous.current) {
      root.current?.querySelector("summary")?.focus({ preventScroll: true });
    }
    previous.current = open;
  }, [open, focusKey]);
  return (
    <details
      ref={root}
      open={open}
      onToggle={(event) => {
        if (event.currentTarget.open !== open)
          onOpenChange(event.currentTarget.open);
      }}
      className="space-y-4"
    >
      <summary className="min-h-control cursor-pointer py-3 font-medium text-brand">
        {title}
      </summary>
      <div className="space-y-4 pt-2">{children}</div>
    </details>
  );
}
