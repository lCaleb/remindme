"use client";
import { useRef, useState, type ReactNode } from "react";
import { useDemo } from "./demo-provider";
import { discardPaymentDraft } from "@/lib/demo-operations";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function PaymentDraftActions({
  draftId,
  primary,
  onDiscard,
}: {
  draftId: string;
  primary: ReactNode;
  onDiscard?: () => void;
}) {
  const { update } = useDemo();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {primary}
        <span ref={trigger}>
          <Button variant="quiet" onClick={() => setConfirmId(draftId)}>
            Descartar borrador
          </Button>
        </span>
      </div>
      {confirmId === draftId && (
        <Notice title="¿Descartar los datos sin confirmar?">
          <p>
            Solo se eliminará este borrador. Tus saldos y los pagos confirmados
            quedan igual.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={async () => {
                if (
                  await update((current) => discardPaymentDraft(current, confirmId))
                ) {
                  setConfirmId(null);
                  onDiscard?.();
                }
              }}
            >
              Sí, descartar
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setConfirmId(null);
                trigger.current
                  ?.querySelector("button")
                  ?.focus({ preventScroll: true });
              }}
            >
              Conservar borrador
            </Button>
          </div>
        </Notice>
      )}
    </div>
  );
}
