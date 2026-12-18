import { Summary } from "@/components/ui/summary";
import { Notice } from "@/components/ui/notice";
import { calculateInterest } from "@/lib/commitment-interest";
import type { Commitment, PaymentPart } from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";

export function PaymentInterestEstimate({ item, part, date }: { item: Commitment; part: PaymentPart; date: string }) {
  const calculation = calculateInterest(item, part, date);
  if (calculation.error) return <Notice title="Revisa la estimación" tone="warning">{calculation.error}</Notice>;
  return <section className="space-y-3" aria-label={`Estimación de ${item.name}`}>
    <Summary label={`Distribución estimada de ${item.name}`} items={[
      { label: "Abono estimado a capital", value: formatMoney(calculation.capitalCents ?? 0) },
      { label: "Intereses estimados del pago", value: calculation.interestCents === null ? "Por confirmar" : formatMoney(calculation.interestCents) },
      ...(calculation.chargesCents ? [{ label: "Otros cargos", value: formatMoney(calculation.chargesCents) }] : []),
      { label: "Capital estimado después del pago", value: formatMoney(item.capitalCents - (calculation.capitalCents ?? 0)) },
      ...(calculation.unpaidInterestCents ? [{ label: "Intereses pendientes estimados", value: formatMoney(calculation.unpaidInterestCents) }] : []),
    ]} />
    <p className="text-caption text-subtle">{calculation.interestCents === null
      ? "Sin una tasa conocida se descuenta provisionalmente el importe, menos cargos, del capital. Los intereses siguen por confirmar; puedes verificar el saldo con tu banco."
      : "Estimación por fechas sobre el capital, con mes comercial de 30 días y sin capitalizar intereses. Puedes indicar el desglose real si el banco cobró algo diferente."}</p>
  </section>;
}
