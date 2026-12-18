"use client";
import { useState } from "react";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { CounterpartFields } from "./counterpart-fields";
import { SelectField } from "@/components/ui/select-field";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { saveCounterpart } from "@/lib/demo-operations";

export function CounterpartPicker({
  commitmentId,
  selectedId,
  onSelect,
  allowManage = true,
}: {
  commitmentId: string;
  selectedId?: string;
  onSelect: (id: string) => void;
  allowManage?: boolean;
}) {
  const { state, update } = useDemo();
  const [id] = useState(() => crypto.randomUUID());
  const key = `counterpart-${commitmentId}`;
  const [draft, change] = useDemoForm(key, {
    id,
    name: "",
    bank: "",
    reference: "",
    notes: "",
    editing: false,
  });
  const selected = state.counterparts.find((c) => c.id === selectedId);
  const [error, setError] = useState("");
  return (
    <div className="space-y-4">
      <p className="text-subtle">
        La persona o entidad a quien pagas. Sus datos se pueden reutilizar en
        otros compromisos.
      </p>
      <SelectField
        label="Contraparte y datos de pago"
        value={selectedId || "none"}
        onValueChange={(id) => onSelect(id === "none" ? "" : id)}
        options={[
          { value: "none", label: "Sin contraparte" },
          ...state.counterparts.map((c) => ({ value: c.id, label: c.name })),
        ]}
      />
      {selected && (!draft.editing || !allowManage) && (
        <div className="space-y-2 text-subtle">
          <p>{selected.bank}</p>
          <p className="break-all">{selected.reference}</p>
          {selected.notes && <p>{selected.notes}</p>}
        </div>
      )}
      {allowManage &&
        (!draft.editing ? (
          <div className="flex flex-wrap gap-3">
            <Button
              variant="quiet"
              onClick={() => {
                change({
                  id: crypto.randomUUID(),
                  name: "",
                  bank: "",
                  reference: "",
                  notes: "",
                  editing: true,
                });
                setError("");
              }}
            >
              Crear contraparte aquí
            </Button>
            {selected && (
              <Button
                variant="quiet"
                onClick={() => {
                  change({ ...selected, editing: true });
                  setError("");
                }}
              >
                Editar datos de la contraparte
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4 rounded-field bg-inset p-4">
            <CounterpartFields value={draft} onChange={change} />
            <p className="text-caption text-subtle">
              Guardar estos datos los hace reutilizables. Si editas una
              contraparte existente, se actualiza en todos sus compromisos. No
              registra un pago.
            </p>
            {error && (
              <Notice title="Revisa la contraparte" tone="error">
                {error}
              </Notice>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    const { editing: _editing, ...counterpart } = draft;
                    void _editing;
                    saveCounterpart(state, counterpart, key);
                    if (
                      await update((current) =>
                        saveCounterpart(current, counterpart, key),
                      )
                    ) {
                      onSelect(draft.id);
                      change({ editing: false });
                      setError("");
                    }
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Guardar y usar contraparte
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  change({ editing: false });
                  setError("");
                }}
              >
                Cancelar edición de contraparte
              </Button>
            </div>
          </div>
        ))}
    </div>
  );
}
