"use client";
import { useState } from "react";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { FormDisclosure } from "@/components/ui/form-disclosure";
import { Button } from "@/components/ui/button";
import { saveCommitmentType } from "@/lib/demo-operations";

export function CommitmentTypePicker({ commitmentId, typeId, typeName, onSelect }: {
  commitmentId: string; typeId?: string; typeName?: string;
  onSelect: (patch: { typeId: string; typeName: string }) => void;
}) {
  const { state, update } = useDemo();
  const [id] = useState(() => crypto.randomUUID());
  const key = `commitment-type-${commitmentId}`;
  const [draft, change] = useDemoForm(key, { id, name: !typeId ? typeName ?? "" : "", editing: false, renaming: false, revision: state.revision });
  const [error, setError] = useState("");
  const selected = state.commitmentTypes.find(t => t.id === typeId);
  const legacy = !typeId && !!typeName;
  return <section className="space-y-3" aria-label="Tipo configurable del compromiso">
    <SelectField label="Tipo de compromiso (opcional)" value={typeId || (legacy ? "legacy" : "none")}
      hint="Usa los nombres que tengan sentido para ti. El tipo no cambia cómo se aplica el pago."
      options={[{ value: "none", label: "Sin tipo" }, ...(legacy ? [{ value: "legacy", label: typeName! }] : []),
        ...state.commitmentTypes.map(t => ({ value: t.id, label: t.name }))]}
      onValueChange={id => {
        if (id === "legacy") return;
        onSelect({ typeId: id === "none" ? "" : id, typeName: state.commitmentTypes.find(t => t.id === id)?.name ?? "" });
      }} />
    {selected && !draft.editing && <Button variant="quiet" onClick={() => {
      change({ id: selected.id, name: selected.name, editing: true, renaming: true, revision: state.revision });
      setError("");
    }}>Editar nombre del tipo</Button>}
    <FormDisclosure open={draft.editing} title={draft.editing && draft.renaming ? "Editar este tipo" : "Crear un tipo"}
      focusKey={draft.id} onOpenChange={open => {
        change(open ? { id: crypto.randomUUID(), name: draft.renaming ? "" : draft.name, editing: true, renaming: false, revision: state.revision } : { editing: false });
        setError("");
      }}>
      <TextField label="Nombre del tipo" value={draft.name} maxLength={50}
        placeholder="Por ejemplo: Vivienda, Estudios, Viajes…" onChange={e => change({ name: e.target.value })} />
      <p className="text-caption text-subtle">{draft.renaming
        ? "El nombre se actualiza en los compromisos que usan este tipo. Sus pagos e intereses se conservan."
        : "Se guarda en tu lista para reutilizarlo. Guardar el tipo no guarda todavía el compromiso."}</p>
      {error && <p role="alert" className="text-error">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={async () => {
          try {
            const type = { id: draft.id, name: draft.name };
            saveCommitmentType(state, type, draft.revision, key);
            if (await update(current => saveCommitmentType(current, type, draft.revision, key))) {
              onSelect({ typeId: type.id, typeName: type.name.trim() });
              setError("");
            } else setError("No se guardó el tipo. Vuelve a abrir la edición y revisa los cambios.");
          } catch (e) { setError((e as Error).message); }
        }}>Guardar y usar tipo</Button>
        <Button variant="quiet" onClick={() => { change({ editing: false }); setError(""); }}>Cancelar edición del tipo</Button>
      </div>
    </FormDisclosure>
  </section>;
}
