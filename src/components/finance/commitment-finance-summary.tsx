"use client";
import { useDemo } from "./demo-provider";
import { CommitmentFinanceAdjustment } from "./commitment-finance-adjustment";
import { Summary } from "@/components/ui/summary";
import { commitmentPaymentTotals } from "@/lib/commitment-interest";
import { dateLabel, type Commitment } from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";
import { paymentNoteTotal } from "@/lib/historical-payment-note";

export function CommitmentFinanceSummary({ item }: { item: Commitment }) {
  const { state } = useDemo();
  const totals = commitmentPaymentTotals(state, item.id);
  const historical = paymentNoteTotal(state, item.id);
  return <section className="space-y-3" aria-label="Capital e intereses del compromiso">
    <h2 className="font-subtitle text-subtitle font-medium">Tu capital y tus pagos</h2>
    <div className="flex flex-wrap gap-3">
      <CommitmentFinanceAdjustment item={item} kind="rate" />
      <CommitmentFinanceAdjustment item={item} kind="balance" />
    </div>
    {item.interestRates?.at(-1) && <p className="text-caption text-subtle">Tasa vigente desde {dateLabel(item.interestRates.at(-1)!.effectiveFrom)}.</p>}
    <Summary label="Resumen de capital e intereses" items={[
      { label: `Capital pendiente${item.capitalEstimated ? " estimado" : ""}`, value: formatMoney(item.capitalCents) },
      { label: "Capital abonado confirmado", value: formatMoney(totals.capital) },
      { label: "Intereses pagados confirmados", value: formatMoney(totals.interest) },
      ...(totals.estimatedCapital || totals.estimatedInterest ? [
        { label: "Capital abonado estimado", value: formatMoney(totals.estimatedCapital) },
        { label: "Intereses pagados estimados", value: formatMoney(totals.estimatedInterest) },
      ] : []),
      ...(totals.charges ? [{ label: "Otros cargos registrados", value: formatMoney(totals.charges) }] : []),
      ...(totals.pending ? [{ label: "Pagos con desglose por confirmar", value: formatMoney(totals.pending) }] : []),
      ...((item.unpaidInterestCents ?? 0) > 0 ? [{ label: "Intereses pendientes estimados al último cálculo", value: formatMoney(item.unpaidInterestCents!) }] : []),
      { label: "Total pagado registrado", value: formatMoney(totals.paid) },
    ]} />
    {historical > 0 && <p className="text-caption text-subtle">Antecedentes informativos: {formatMoney(historical)}. Ya incluidos en los saldos iniciales; no se suman otra vez al capital o intereses abonados con desglose.</p>}
    <p className="text-caption text-subtle">Solo suma pagos vigentes registrados en Remindme; excluye registros sustituidos y ajustes de saldo. Verificar el capital no confirma los desgloses pendientes.</p>
  </section>;
}
