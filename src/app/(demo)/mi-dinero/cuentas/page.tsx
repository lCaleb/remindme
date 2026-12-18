"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { quietLink } from "@/components/finance/finance-workspace";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  accountKinds,
  accountKindLabel,
  type Account,
} from "@/lib/demo-finance";
import { useDemoForm } from "@/components/finance/use-demo-form";
import { saveAccount } from "@/lib/demo-operations";
import { SelectField } from "@/components/ui/select-field";
import { FormDisclosure } from "@/components/ui/form-disclosure";
import { Notice } from "@/components/ui/notice";

export default function AccountsPage() {
  return (
    <Suspense fallback={<p>Preparando cuentas…</p>}>
      <AccountsContent />
    </Suspense>
  );
}
function AccountsContent() {
  const params = useSearchParams();
  const { state, update } = useDemo();
  const [editingId, setEditingId] = useState<string | null>(
    params.get("editar"),
  );
  const [newId, setNewId] = useState(() => crypto.randomUUID());
  const editing = state.accounts.find((account) => account.id === editingId);
  const draftKey = `account-${editingId ?? "new"}`;
  const [form, change] = useDemoForm(draftKey, {
    id: editing?.id ?? newId,
    name: editing?.name ?? "",
    kind: editing?.kind ?? ("bank" as NonNullable<Account["kind"]>),
  });
  const [open, setOpen] = useState(params.get("crear") === "1" || !!editingId);
  const [saved, setSaved] = useState("");
  return (
    <>
      <Link href="/mi-dinero" className={quietLink}>
        ← Mi dinero
      </Link>
      <h1 className="font-title text-title">Cuentas y efectivo.</h1>
      <p className="text-subtle">
        Añade un banco, una billetera o efectivo. Después puedes actualizar su
        saldo real.
      </p>
      <ul className="space-y-3">
        {state.accounts.map((a) => (
          <li
            key={a.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3"
          >
            <div>
              <p>{a.name}</p>
              <p className="text-caption text-subtle">{accountKindLabel(a)}</p>
            </div>
            <Button
              variant="quiet"
              onClick={() => {
                setEditingId(a.id);
                setOpen(true);
                setSaved("");
              }}
            >
              Editar {a.name}
            </Button>
          </li>
        ))}
      </ul>
      <FormDisclosure
        focusKey={form.id}
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Editar ${editing.name}` : "Crear cuenta"}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await update((current) => saveAccount(current, form, draftKey))) {
              setSaved(editing ? "Cuenta actualizada" : "Cuenta creada");
              setOpen(false);
              setEditingId(null);
              setNewId(crypto.randomUUID());
            }
          }}
        >
          <TextField
            label={
              editing ? "Nombre de la cuenta" : "Nombre de la nueva cuenta"
            }
            required
            maxLength={60}
            value={form.name}
            onChange={(e) => {
              change({ name: e.target.value });
              setSaved("");
            }}
          />
          <SelectField
            label="Tipo de cuenta"
            value={form.kind}
            onValueChange={(kind) =>
              change({ kind: kind as NonNullable<Account["kind"]> })
            }
            options={Object.entries(accountKinds).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <p className="text-caption text-subtle">
            El nombre es libre: BBVA, cuenta de nómina, billetera o efectivo.
            Editar nombre o tipo conserva el saldo y los movimientos.
          </p>
          <Button type="submit">
            {editing ? "Guardar cuenta" : "Crear cuenta en $0"}
          </Button>
          <Button
            variant="quiet"
            onClick={async () => {
              await update((current) => ({
                ...current,
                forms: { ...current.forms, [draftKey]: undefined },
              }));
              setEditingId(null);
              setNewId(crypto.randomUUID());
              setOpen(false);
            }}
          >
            Cancelar
          </Button>
        </form>
      </FormDisclosure>
      {saved && (
        <Notice title={saved} tone="success">
          Actualiza su saldo real en Mi dinero cuando quieras.
        </Notice>
      )}
    </>
  );
}
