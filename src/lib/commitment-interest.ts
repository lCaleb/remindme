import type { Commitment, DemoState, PaymentPart } from "./demo-finance";
import { validDate, withinLimit as money } from "./finance-validation";

export type InterestRate = {
  percent: number | null;
  period: "monthly" | "annual";
  effectiveFrom: string;
};
export type PaymentBreakdown = {
  capitalCents: number | null;
  interestCents: number | null;
  chargesCents: number | null;
  estimated: boolean;
};
export type InterestCalculation = PaymentBreakdown & {
  unpaidInterestCents: number;
  through: string;
  error: string | null;
};
const date = (value: unknown): value is string =>
  typeof value === "string" && validDate(value);

export function validInterestRate(value: unknown): value is InterestRate {
  if (!value || typeof value !== "object") return false;
  const r = value as InterestRate;
  return (r.period === "monthly" || r.period === "annual") && date(r.effectiveFrom) &&
    (r.percent === null || (typeof r.percent === "number" && Number.isFinite(r.percent) && r.percent >= 0 && r.percent <= 1000));
}

export function validInterestState(item: Commitment) {
  const rates = item.interestRates;
  return (rates === undefined || (Array.isArray(rates) && rates.length > 0 &&
    rates.every(validInterestRate) && rates.every((r, i) => i === 0 || rates[i - 1].effectiveFrom < r.effectiveFrom))) &&
    (item.interestThrough === undefined || date(item.interestThrough)) &&
    (item.unpaidInterestCents === undefined || money(item.unpaidInterestCents)) &&
    (item.capitalEstimated === undefined || typeof item.capitalEstimated === "boolean");
}

export const monthlyRate = (rate: InterestRate) => rate.percent === null ? null :
  rate.period === "monthly" ? rate.percent / 100 : Math.expm1(Math.log1p(rate.percent / 100) / 12);
export const rateLabel = (rate?: InterestRate) => !rate || rate.percent === null ? "Tasa por definir" :
  `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 6 }).format(rate.percent)} % ${rate.period === "monthly" ? "mensual efectiva" : "efectiva anual"}`;

// Estimación simple sobre capital: mes comercial 30/360, sin capitalizar intereses.
// El último día de febrero también representa el día 30. No se presenta como liquidación bancaria.
function commercialDay(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return y * 360 + (m - 1) * 30 + (d === last ? 30 : Math.min(d, 30));
}

export function calculateInterest(item: Commitment, part: PaymentPart, paidOn: string): InterestCalculation {
  const rates = item.interestRates ?? [];
  const from = item.interestThrough ?? rates[0]?.effectiveFrom ?? paidOn;
  const result: InterestCalculation = {
    capitalCents: null, interestCents: null, chargesCents: part.chargesCents ?? 0,
    estimated: true, unpaidInterestCents: item.unpaidInterestCents ?? 0, through: paidOn, error: null,
  };
  if (!date(paidOn) || paidOn < from) return { ...result, error: "La fecha del pago debe ser igual o posterior al inicio del cálculo y al último pago. Para un pago anterior, indica el desglose real." };
  if (!money(part.amountCents) || !money(result.chargesCents) || result.chargesCents > part.amountCents)
    return { ...result, error: "Revisa el importe y los cargos del pago." };
  const segments = [from, ...rates.map(r => r.effectiveFrom).filter(d => d > from && d < paidOn), paidOn];
  let accrued = item.unpaidInterestCents ?? 0;
  // Una tasa desconocida posterior invalida la parte desconocida del intervalo, aunque dure cero días.
  const active = rates.filter(r => r.effectiveFrom <= from).at(-1);
  let known = !!active && active.percent !== null;
  for (let i = 1; i < segments.length; i++) {
    const rate = rates.filter(r => r.effectiveFrom <= segments[i - 1]).at(-1);
    const monthly = rate ? monthlyRate(rate) : null;
    if (monthly === null) known = false;
    else accrued += item.capitalCents * monthly * Math.max(0, commercialDay(segments[i]) - commercialDay(segments[i - 1])) / 30;
  }
  accrued = Math.round(accrued);
  if (!money(accrued)) return { ...result, error: "El interés calculado supera el importe permitido." };
  const available = part.amountCents - result.chargesCents;
  const interest = known ? Math.min(available, accrued) : 0;
  const capital = available - interest;
  if (capital > item.capitalCents) return { ...result, error: "El pago supera el capital y los intereses estimados. Ajusta el importe o registra el desglose real." };
  return {
    ...result, capitalCents: capital, interestCents: known ? interest : null,
    unpaidInterestCents: known ? accrued - interest : (item.unpaidInterestCents ?? 0),
  };
}

/** Solo pagos activos; importes sin desglose se mantienen pendientes, nunca como intereses cero. */
export function commitmentPaymentTotals(state: DemoState, id: string) {
  const totals = { paid: 0, capital: 0, interest: 0, charges: 0, estimatedCapital: 0, estimatedInterest: 0, pending: 0 };
  for (const record of state.records) {
    if (record.kind !== "payment" || record.status === "corrected") continue;
    const application = record.applications?.find(a => a.commitmentId === id);
    const draft = record.originalDraft;
    const part = draft ? [draft, ...(draft.allocations ?? [])].find(p => p.commitmentId === id) : undefined;
    if (!application && !part) continue;
    const amount = application?.amountCents ?? part?.amountCents ?? 0;
    totals.paid += amount;
    const breakdown = application?.breakdown ?? (part?.bankMode === "known" ? { ...part, estimated: false } :
      part?.bankMode === "capital" ? { capitalCents: amount, interestCents: 0, chargesCents: 0, estimated: false } : undefined);
    if (!breakdown) { totals.pending += amount; continue; }
    if (breakdown.estimated) {
      totals.estimatedCapital += breakdown.capitalCents ?? 0;
      totals.estimatedInterest += breakdown.interestCents ?? 0;
    } else {
      totals.capital += breakdown.capitalCents ?? 0;
      totals.interest += breakdown.interestCents ?? 0;
    }
    totals.charges += breakdown.chargesCents ?? 0;
    if (breakdown.interestCents === null || breakdown.capitalCents === null) totals.pending += amount;
  }
  return totals;
}
