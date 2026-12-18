"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { useDemoForm } from "@/components/finance/use-demo-form";
import { CounterpartCard } from "@/components/finance/counterpart-card";
import { quietLink } from "@/components/finance/finance-workspace";
import { Button } from "@/components/ui/button";
import { CounterpartFields } from "@/components/finance/counterpart-fields";
import { FormDisclosure } from "@/components/ui/form-disclosure";
import { Notice } from "@/components/ui/notice";
import { saveCounterpart } from "@/lib/demo-operations";

export default function CounterpartsPage() {
  const { state, update } = useDemo();
  const [id, setId] = useState(() => crypto.randomUUID());
  const [form, change] = useDemoForm("counterpart", {
    id,
    name: "",
    bank: "",
    reference: "",
    notes: "",
  });
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const editing = state.counterparts.find((c) => c.id === form.id);
  const reset = () => {
    const nextId = crypto.randomUUID();
    setId(nextId);
    change({ id: nextId, name: "", bank: "", reference: "", notes: "" });
  };
  return (
    <>
      <Link href="/compromisos" className={quietLink}>
        ← Compromisos
      </Link>
      <h1 className="font-title text-title">Contrapartes.</h1>
      <p className="text-subtle">
        Guarda datos reutilizables y asígnalos al crear o editar un compromiso.
        Guarda aquí a quién pagas y sus datos de pago.
      </p>
      {state.counterparts.map((c) => (
        <CounterpartCard
          key={c.id}
          id={c.id}
          variant="list"
          actions={
            <Button
              variant="quiet"
              onClick={() => {
                change(c);
                setSaved(false);
                setOpen(true);
              }}
            >
              Editar {c.name}
            </Button>
          }
        />
      ))}
      {saved && (
        <Notice title="Datos de pago guardados" tone="success">
          Puedes seleccionarlos en cualquier compromiso. No se registró un pago.
        </Notice>
      )}
      <FormDisclosure
        focusKey={form.id}
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (value) setSaved(false);
        }}
        title={editing ? `Editar ${editing.name}` : "Crear contraparte"}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await update((current) => saveCounterpart(current, form))) {
              setSaved(true);
              setOpen(false);
              setId(crypto.randomUUID());
            }
          }}
        >
          <h2 className="font-subtitle text-subtitle font-medium">
            Guardar datos de pago
          </h2>
          <CounterpartFields
            value={form}
            onChange={(patch) => {
              change(patch);
              setSaved(false);
            }}
          />
          <Button type="submit">Guardar contraparte</Button>
          <Button
            variant="quiet"
            onClick={() => {
              reset();
              setOpen(false);
              setSaved(false);
            }}
          >
            Cancelar
          </Button>
        </form>
      </FormDisclosure>
    </>
  );
}
