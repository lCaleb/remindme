"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { dateLabel, type DemoState, type Draft } from "@/lib/demo-finance";
import { latestAccountAdjustment } from "@/lib/balance-reconciliation";
import { formatMoney } from "@/lib/money";

export function HistoricalPaymentOptions({ state, draft, onChange, onView, onUnclear }: {
  state: DemoState; draft: Draft; onChange: (patch: Partial<Draft>) => void;
  onView: (id: string) => void; onUnclear: () => void;
}) {
  const [open, setOpen] = useState(!!draft.includedInAdjustmentId);
  const adjustment = latestAccountAdjustment(state, draft.source);
  const canInclude = adjustment && draft.date <= adjustment.date;
  const records = state.records.filter(r => ["payment", "payment_note"].includes(r.kind) && r.status !== "corrected" &&
    r.applications?.some(a => a.commitmentId === draft.commitmentId));
  return <details className="space-y-4" open={open} onToggle={event => {
    if (event.currentTarget.open !== open) setOpen(event.currentTarget.open);
  }}>
    <summary className="min-h-control cursor-pointer py-3 text-brand">¿Es un pago antiguo?</summary>
    <p className="text-caption text-subtle">¿El saldo que registraste ya refleja este pago? Si solo lo incluye la cuenta, puedes aplicar lo pendiente del compromiso sin descontar dinero otra vez. Si también lo incluye la deuda, guárdalo como antecedente, sin volver a aplicar el abono.</p>
    {canInclude && <label className="flex min-h-control items-start gap-3">
      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand" checked={!!draft.includedInAdjustmentId}
        onChange={e => onChange({ includedInAdjustmentId: e.target.checked ? adjustment.id : undefined })} />
      <span>Ya estaba en el saldo real del {dateLabel(adjustment.date)}: aplicar al compromiso sin descontar otra vez de la cuenta</span>
    </label>}
    {!canInclude && <p className="text-caption text-subtle">Para enlazarlo a un saldo real de la cuenta se necesita un ajuste identificable de esa cuenta, de la misma fecha o posterior al pago.</p>}
    {records.length > 0 && <SelectField label="Consultar un pago que ya registré" value="none"
      hint="Solo abre el registro existente. No descuenta dinero ni aplica otra vez el abono."
      options={[{ value: "none", label: "Elegir un registro existente" }, ...records.map((r, i) => ({ value: r.id,
        label: `Registro ${i + 1} · ${dateLabel(r.date)} · ${formatMoney(r.amountCents)} · ${r.account}` }))]}
      onValueChange={id => { if (id !== "none") onView(id); }} />}
    <Button variant="quiet" disabled={!!draft.allocations?.length} onClick={onUnclear}>La deuda ya lo incluye, pero no veo el pago</Button>
    {!!draft.allocations?.length && <p className="text-caption text-subtle">El antecedente corresponde a un compromiso a la vez. Para anotarlo, vuelve al reparto y deja solo ese compromiso; no borraremos los demás importes por ti.</p>}
  </details>;
}
