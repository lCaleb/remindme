"use client";
import { useState, type ReactNode } from "react";
import { Panel } from "@/components/ui/panel";
import { useDemo } from "./demo-provider";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function CounterpartCard({
  id,
  actions,
  variant = "content",
  title = "Datos de pago",
}: {
  id?: string;
  actions?: ReactNode;
  variant?: "content" | "list";
  title?: string;
}) {
  const { state } = useDemo();
  const [message, setMessage] = useState("");
  const item = state.counterparts.find((c) => c.id === id);
  if (!item)
    return (
      <Panel variant={variant} aria-label={title} className="space-y-3">
        <h2 className="font-subtitle text-subtitle font-medium">{title}</h2>
        <p className="text-subtle">No has asociado una contraparte.</p>
        {actions}
      </Panel>
    );
  return (
    <Panel variant={variant} aria-label={title} className="space-y-3">
      <h2 className="font-subtitle text-subtitle font-medium">{title}</h2>
      <p>
        {item.name} · {item.bank}
      </p>
      <p className="break-all">{item.reference}</p>
      {item.notes && <p className="text-caption text-subtle">{item.notes}</p>}
      <Button
        variant="quiet"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              `${item.name}\n${item.bank}\n${item.reference}`,
            );
            setMessage("Datos copiados. Esto no confirma ningún pago.");
          } catch {
            setMessage(
              "No se pudo copiar. Puedes seleccionar los datos visibles.",
            );
          }
        }}
      >
        Copiar datos
      </Button>
      <p className="text-caption text-subtle">
        Copia estos datos para usarlos en tu banco o billetera.
      </p>
      {message && <Notice title={message} />}
      {actions}
    </Panel>
  );
}
