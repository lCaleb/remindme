"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { quietLink } from "@/components/finance/finance-workspace";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { FormDisclosure } from "@/components/ui/form-disclosure";
import { Notice } from "@/components/ui/notice";
import { saveCategory } from "@/lib/demo-operations";

export default function CategoriesPage() {
  const { state, update } = useDemo();
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <>
      <Link href="/mi-dinero" className={quietLink}>
        ← Mi dinero
      </Link>
      <h1 className="font-title text-title">Tus categorías.</h1>
      <ul className="space-y-3">
        {state.categories.map((category) => (
          <li key={category} className="border-b border-line py-3">
            {category}
          </li>
        ))}
      </ul>
      <FormDisclosure
        open={open}
        onOpenChange={setOpen}
        title="Crear categoría"
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await update((current) => saveCategory(current, name))
            ) {
              setMessage(
                "Categoría añadida. Ya puedes usarla en ingresos y salidas.",
              );
              setName("");
              setOpen(false);
            }
          }}
        >
          <TextField
            label="Nueva categoría"
            value={name}
            required
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit">Añadir categoría</Button>
          <Button
            variant="quiet"
            onClick={() => {
              setName("");
              setOpen(false);
            }}
          >
            Cancelar
          </Button>
        </form>
      </FormDisclosure>
      {message && <Notice title={message} />}
    </>
  );
}
