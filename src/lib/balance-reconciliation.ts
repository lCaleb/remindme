import type { DemoState, Record as FinanceRecord } from "./demo-finance";

type HistoricalMovement = {
  kind: string;
  accountId: string;
  date: string;
  includedInAdjustmentId?: string;
};

export function latestAccountAdjustment(state: DemoState, accountId: string): FinanceRecord | undefined {
  return state.records.findLast(record => record.kind === "adjustment" && record.balanceScope === "account" && record.accountId === accountId);
}

/** Un enlace nuevo requiere el último corte; los enlaces históricos conservan el corte original. */
export function includedBalanceAdjustment(state: DemoState, movement: HistoricalMovement) {
  if (!movement.includedInAdjustmentId) return undefined;
  if (!["income", "expense", "transfer"].includes(movement.kind))
    throw new Error("Esta inclusión solo está disponible para ingresos, gastos y transferencias.");
  return accountAdjustmentForInclusion(state, movement.accountId, movement.date, movement.includedInAdjustmentId);
}

/** Política de cuenta compartida; aplicar la deuda es una decisión separada del flujo de pagos. */
export function accountAdjustmentForInclusion(state: DemoState, accountId: string, date: string, adjustmentId: string) {
  const adjustment = latestAccountAdjustment(state, accountId);
  if (!adjustment || adjustment.id !== adjustmentId)
    throw new Error("El saldo real cambió o el ajuste no corresponde a esta cuenta. Vuelve a revisar el movimiento.");
  if (date > adjustment.date)
    throw new Error("El movimiento es posterior al saldo real elegido; no puede estar incluido en ese ajuste.");
  return adjustment;
}
