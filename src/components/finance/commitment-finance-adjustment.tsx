"use client";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { useDemo } from "./demo-provider";
import { InterestRateFields } from "./interest-rate-fields";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { TextField } from "@/components/ui/text-field";
import { localToday, type Commitment } from "@/lib/demo-finance";
import { rateLabel, type InterestRate } from "@/lib/commitment-interest";
import { adjustCommitmentFinance } from "@/lib/demo-operations";

function AdjustmentForm({ item, kind, onDone }: { item: Commitment; kind: "rate" | "balance"; onDone: () => void }) {
  const { state, update } = useDemo();
  const [revision] = useState(state.revision);
  const [rate, setRate] = useState<InterestRate>({ percent: item.interestRates?.at(-1)?.percent ?? null,
    period: item.interestRates?.at(-1)?.period ?? "monthly", effectiveFrom: localToday() });
  const [capital, setCapital] = useState<number | null>(item.capitalCents);
  const [date, setDate] = useState(localToday());
  const [error, setError] = useState("");
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); e.stopPropagation();
    try {
      if (kind === "balance" && capital === null) throw new Error("Indica el capital que muestra tu banco.");
      const change = kind === "rate" ? { kind, rate } as const : { kind, capitalCents: capital!, effectiveFrom: date } as const;
      adjustCommitmentFinance(state, item.id, change, revision);
      if (await update(current => adjustCommitmentFinance(current, item.id, change, revision))) onDone();
      else setError("No se guardó el ajuste. Los datos pudieron cambiar en otra pestaña; cierra y vuelve a abrirlo. Tus pagos se conservan.");
    } catch (err) { setError((err as Error).message); }
  }}>
    <p className="text-subtle">{item.name}. Este ajuste conserva tus pagos anteriores y no mueve dinero de tus cuentas.</p>
    {kind === "rate" ? <InterestRateFields value={rate} onChange={setRate} /> : <>
      <MoneyInput label="Capital que muestra el banco" valueCents={capital} onValueChange={setCapital}
        hint="Usa el capital pendiente, sin sumar intereses, seguros ni cuotas futuras." />
      <TextField label="Saldo verificado a fecha de" type="date" required value={date} onChange={e => setDate(e.target.value)} />
      <p className="text-caption text-subtle">Los desgloses desconocidos siguen pendientes. Este cambio ajusta el capital; no lo cuenta como capital pagado.</p>
    </>}
    {error && <p role="alert" className="text-error">{error}</p>}
    <div className="flex flex-wrap gap-3 border-t border-line pt-4">
      <Button type="submit">Guardar ajuste</Button>
      <Button variant="quiet" onClick={onDone}>Cancelar</Button>
    </div>
  </form>;
}

export function CommitmentFinanceAdjustment({ item, kind, disabled = false }: { item: Commitment; kind: "rate" | "balance"; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const title = kind === "rate" ? "Ajustar tasa" : "Verificar capital pendiente";
  return <>
    <Button variant="quiet" disabled={disabled} onClick={() => setOpen(true)} aria-label={`${title} de ${item.name}`}>
      <Pencil aria-hidden="true" className="size-4 shrink-0" />
      {kind === "rate" ? rateLabel(item.interestRates?.at(-1)) : "Verificar saldo de la deuda"}
    </Button>
    {open && <Modal title={title} onClose={() => setOpen(false)}>
      <AdjustmentForm item={item} kind={kind} onDone={() => setOpen(false)} />
    </Modal>}
  </>;
}
