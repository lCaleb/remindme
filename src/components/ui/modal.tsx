"use client";
import { useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SessionVisibility } from "@/components/auth/session-visibility";
import { createPortal } from "react-dom";
import { Button } from "./button";
import { PortalContainer } from "./portal-container";

/** Montar al abrir; Escape, foco y fondo inactivo los gestiona el diálogo nativo. */
export function Modal({ title, children, onClose, closeLabel = "Cerrar ajuste" }: { title: string; children: ReactNode; onClose: () => void; closeLabel?: string }) {
  const sessionVisible = useContext(SessionVisibility);
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!sessionVisible) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [sessionVisible]);
  if (typeof document === "undefined" || !sessionVisible) return null;
  return createPortal(
    <dialog ref={ref} aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-modal w-modal max-w-payment overflow-y-auto overscroll-contain rounded-panel border border-line bg-surface p-6 font-body text-body text-content shadow-ambient backdrop:bg-canvas/75 motion-safe:animate-confirm-enter"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const bounds = e.currentTarget.getBoundingClientRect();
        if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) onClose();
      }}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 id={titleId} className="font-title text-desktop-title">{title}</h2>
        <Button variant="quiet" onClick={onClose} aria-label={closeLabel}>Cerrar</Button>
      </div>
      <PortalContainer.Provider value={container}>
        {children}
        <div ref={setContainer} />
      </PortalContainer.Provider>
    </dialog>, document.body,
  );
}
