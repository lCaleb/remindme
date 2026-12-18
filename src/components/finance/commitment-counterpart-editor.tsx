"use client";
import { useState } from "react";
import { useDemo } from "./demo-provider";
import { CounterpartPicker } from "./counterpart-picker";
import { associateCounterpart } from "@/lib/demo-operations";
import { BackControl } from "@/components/ui/back-control";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function CommitmentCounterpartEditor({
  commitmentId,
  onDone,
}: {
  commitmentId: string;
  onDone: () => void;
}) {
  const { state, update } = useDemo();
  const commitment = state.commitments.find((item) => item.id === commitmentId);
  const [originalId] = useState(commitment?.counterpartId ?? "");
  const [selectedId, setSelectedId] = useState(originalId);
  const [error, setError] = useState("");
  return (
    <>
      <BackControl label="Volver al pago" onBack={onDone} />
      <h1 className="font-title text-title">A quién pagas.</h1>
      {commitment ? (
        <>
          <p className="text-subtle">
            Selecciona la contraparte de {commitment.name}. Esta asociación se
            guardará en el compromiso y aparecerá en sus pagos.
          </p>
          <form
            className="space-y-5"
            onSubmit={async (event) => {
              event.preventDefault();
              try {
                associateCounterpart(
                  state,
                  commitmentId,
                  selectedId,
                  originalId,
                );
                if (
                  await update((current) =>
                    associateCounterpart(
                      current,
                      commitmentId,
                      selectedId,
                      originalId,
                    ),
                  )
                )
                  onDone();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <CounterpartPicker
              commitmentId={commitmentId}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setError("");
              }}
              allowManage={false}
            />
            <p className="text-caption text-subtle">
              Para crear una contraparte o editar sus datos compartidos, usa
              Crear/Editar compromiso.
            </p>
            {error && (
              <Notice title="Revisa la asociación" tone="error">
                {error}
              </Notice>
            )}
            <div className="flex flex-wrap gap-3">
              <Button type="submit">Guardar asociación</Button>
              <Button variant="quiet" onClick={onDone}>
                Cancelar
              </Button>
            </div>
          </form>
        </>
      ) : (
        <Notice title="Compromiso no disponible">
          Vuelve al pago para revisar sus datos.
        </Notice>
      )}
    </>
  );
}
