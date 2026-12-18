import { applyInstallments, expandForPayment, hasInterest, localToday, paymentCoverage, paymentParts, withinLimit, type DemoState, type Draft, type Record as PaymentRecord } from "./demo-finance";
import { calculateInterest, type PaymentBreakdown } from "./commitment-interest";
import { trackedCommand } from "./finance-command";

export type CorrectionPart = { commitmentId: string; amountCents: number | null; mode: "historical" | "confirmed" | "capital"; interestCents: number | null; chargesCents: number | null };
export type PaymentCorrection = { id: string; originalId: string; reason: string; parts: CorrectionPart[] };
const fail = (message: string): never => { throw new Error(message); };

export function correctionDefaults(record: PaymentRecord): CorrectionPart[] {
  return (record.applications ?? []).map(app => {
    const part = record.originalDraft && paymentParts(record.originalDraft).find(p => p.commitmentId === app.commitmentId);
    return { commitmentId: app.commitmentId, amountCents: app.amountCents,
      mode: part?.bankMode === "capital" ? "capital" : (app.breakdown && !app.breakdown.estimated) || part?.bankMode === "known" ? "confirmed" : "historical",
      interestCents: app.breakdown?.interestCents ?? (part?.bankMode === "known" ? part.interestCents : 0), chargesCents: app.breakdown?.chargesCents ?? part?.chargesCents ?? 0 };
  });
}

/** Append differences only; later records and absolute verifications stay authoritative. */
export function planPaymentCorrection(state: DemoState, input: PaymentCorrection, expectedRevision: number) {
  if (expectedRevision !== state.revision) fail("Los datos cambiaron. Vuelve a revisar la corrección.");
  if (state.draft) fail("Termina o descarta el pago pendiente antes de corregir otro.");
  if (!input || typeof input.id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.id) || typeof input.reason !== "string" || input.reason.length > 200 || !Array.isArray(input.parts)) fail("Revisa los datos de la corrección.");
  if (state.records.some(r => r.id === input.id)) fail("Esta corrección ya fue registrada.");
  const original = state.records.find(r => r.id === input.originalId);
  if (!original || original.kind !== "payment" || original.status === "corrected" || !original.before || !original.originalDraft) fail("Elige un pago activo con sus condiciones originales guardadas.");
  const payment = original!;
  const root = state.records.find(r => r.id === (payment.correction?.rootPaymentId ?? payment.id))!;
  if (!root?.before || !root.originalDraft || root.kind !== "payment") fail("No encontramos las condiciones históricas de este pago.");
  const later = state.records.slice(state.records.indexOf(root) + 1);
  const apps = payment.applications ?? [];
  if (!apps.length || apps.length !== input.parts.length || new Set(input.parts.map(p => p.commitmentId)).size !== apps.length || input.parts.some(p => !apps.some(a => a.commitmentId === p.commitmentId))) fail("Conserva los compromisos del pago original.");
  const lineage = new Set<string>();
  let ancestor: PaymentRecord | undefined = payment;
  while (ancestor && !lineage.has(ancestor.id)) { lineage.add(ancestor.id); ancestor = ancestor.correctsId ? state.records.find(r => r.id === ancestor!.correctsId) : undefined; }
  const cashEffect = root.accountId && root.accountId !== "none" ? root : state.records.find(r => r.kind === "expense" && r.linkedPaymentId && lineage.has(r.linkedPaymentId));
  const account = state.accounts.find(a => a.id === cashEffect?.accountId);
  if (cashEffect && !account) fail("La cuenta original ya no está disponible.");
  const cashIndex = cashEffect ? state.records.indexOf(cashEffect) : -1;
  const cashCut = cashEffect && (state.records.filter((r, i) => i > cashIndex && r.kind === "adjustment" && r.balanceScope === "account" && r.accountId === account?.id).at(-1)
    ?? state.records.find(r => r.id === cashEffect.includedInAdjustmentId));
  const total = input.parts.reduce((sum, p) => sum + (p.amountCents ?? 0), 0);
  if (!withinLimit(total) || total === 0 || input.parts.some(p => !withinLimit(p.amountCents) || p.amountCents === 0 || !["historical", "confirmed", "capital"].includes(p.mode) || !withinLimit(p.chargesCents))) fail("Escribe importes mayores que $0 y revisa los cargos.");
  const balanceBeforeCents = account?.balanceCents ?? 0;
  const cashBaseline = cashEffect?.beforeCents ?? 0;
  const balanceAfterCents = !account || cashCut ? balanceBeforeCents : balanceBeforeCents + Math.min(payment.amountCents, cashBaseline) - Math.min(total, cashBaseline);
  if (!withinLimit(balanceAfterCents)) fail("La diferencia supera el saldo disponible. Verifica el saldo real de tu cuenta antes de corregir.");
  const changes = input.parts.map(part => {
    const current = state.commitments.find(c => c.id === part.commitmentId);
    const frozen = root.before!.commitments.find(c => c.id === part.commitmentId);
    const historicalPart = paymentParts(root.originalDraft!).find(p => p.commitmentId === part.commitmentId);
    const oldApp = apps.find(a => a.commitmentId === part.commitmentId)!;
    if (!current || !frozen || !historicalPart) fail("No encontramos el compromiso y su cálculo original.");
    const item = current!, basis = frozen!, oldPart = historicalPart!;
    const previousPart = paymentParts(payment.originalDraft!).find(p => p.commitmentId === part.commitmentId)!;
    if ((part.mode === "capital") !== (oldPart.bankMode === "capital")) fail("Esta corrección conserva el tipo de pago original.");
    const amount = part.amountCents!;
    let breakdown: PaymentBreakdown | undefined;
    if (hasInterest(basis)) {
      if (part.mode === "historical") {
        const calculation = calculateInterest(basis, { ...oldPart, amountCents: amount, chargesCents: part.chargesCents }, root.date);
        if (calculation.error) fail(calculation.error);
        breakdown = { capitalCents: calculation.capitalCents, interestCents: calculation.interestCents, chargesCents: calculation.chargesCents, estimated: true };
      } else {
        const interest = part.mode === "capital" ? 0 : part.interestCents;
        const charges = part.mode === "capital" ? 0 : part.chargesCents;
        if (!withinLimit(interest) || !withinLimit(charges) || interest! + charges! > amount) fail("Los intereses y cargos no pueden superar el importe pagado.");
        breakdown = { capitalCents: amount - interest! - charges!, interestCents: interest!, chargesCents: charges!, estimated: false };
      }
    } else if (basis.kind !== "saving") breakdown = { capitalCents: amount, interestCents: 0, chargesCents: 0, estimated: false };
    // Old untyped adjustments are conservatively treated as capital verifications.
    const capitalCut = later.filter(r => r.kind === "adjustment" && r.applications?.some(a => a.commitmentId === item.id) && r.adjustmentType !== "rate").at(-1);
    const oldCapital = hasInterest(basis) ? oldApp.breakdown?.capitalCents ?? (previousPart.bankMode === "known" ? previousPart.capitalCents ?? 0 : previousPart.bankMode === "capital" ? oldApp.amountCents : 0) : basis.kind === "debt" ? Math.min(basis.capitalCents, oldApp.amountCents) : 0;
    const newCapital = hasInterest(basis) ? breakdown?.capitalCents ?? 0 : basis.kind === "debt" ? Math.min(basis.capitalCents, amount) : 0;
    if (hasInterest(basis) && newCapital > basis.capitalCents) fail("El capital calculado supera la deuda original. Revisa el importe y el desglose.");
    const capitalAfterCents = capitalCut ? item.capitalCents : item.capitalCents + oldCapital - newCapital;
    if (!withinLimit(capitalAfterCents)) fail("La corrección supera el capital pendiente después de los pagos posteriores. Verifica el saldo real de la deuda antes de continuar.");
    const asOf = localToday(new Date(root.originalDraft!.savedAt));
    const oldCoverage = oldApp.coverage ?? paymentCoverage(basis, { ...root.originalDraft!, ...oldPart }, asOf);
    const expanded = expandForPayment(item, amount);
    const refunded = { ...expanded, installments: expanded.installments.map(row => ({ ...row, remainingCents: row.remainingCents + (oldCoverage.find(c => c.date === row.date)?.amountCents ?? 0) })) };
    if (oldCoverage.some(c => !refunded.installments.some(row => row.date === c.date))) fail("La programación cambió y falta una cuota del pago original. Revisa el compromiso antes de corregir.");
    const quotaAmount = part.mode === "capital" ? 0 : amount;
    if (!hasInterest(item) && item.kind !== "saving" && quotaAmount > refunded.installments.reduce((s, r) => s + r.remainingCents, 0)) fail("El importe supera las cuotas pendientes de este compromiso.");
    const installments = hasInterest(item) && capitalAfterCents === 0 && !capitalCut ? refunded.installments.map(row => ({ ...row, remainingCents: 0 })) : applyInstallments(refunded.installments, quotaAmount);
    const coverage = refunded.installments.map((row, i) => ({ date: row.date, amountCents: row.remainingCents - installments[i].remainingCents })).filter(row => row.amountCents > 0);
    const accumulatedCents = item.kind === "saving" ? (item.accumulatedCents ?? 0) - oldApp.amountCents + amount : item.accumulatedCents;
    if (accumulatedCents !== undefined && !withinLimit(accumulatedCents)) fail("Revisa el acumulado después de la corrección.");
    const pendingBreakdownCents = item.pendingBreakdownCents - (hasInterest(basis) && previousPart.bankMode === "pending" ? oldApp.amountCents : 0);
    if (!withinLimit(pendingBreakdownCents)) fail("Revisa el desglose pendiente de este compromiso.");
    // Carry only the difference in estimated unpaid interest, without repricing later payments.
    let unpaidInterestCents = item.unpaidInterestCents;
    if (!capitalCut && hasInterest(basis) && part.mode === "historical" && oldApp.breakdown?.estimated) {
      const previous = calculateInterest(basis, { ...oldPart, amountCents: oldApp.amountCents, chargesCents: oldApp.breakdown.chargesCents }, root.date);
      const corrected = calculateInterest(basis, { ...oldPart, amountCents: amount, chargesCents: part.chargesCents }, root.date);
      unpaidInterestCents = (item.unpaidInterestCents ?? 0) + corrected.unpaidInterestCents - previous.unpaidInterestCents;
      if (!withinLimit(unpaidInterestCents)) fail("Los pagos posteriores ya absorbieron estos intereses. Verifica el saldo real de la deuda antes de corregir.");
    }
    return { before: item, after: { ...item, installments, capitalCents: capitalAfterCents, pendingBreakdownCents,
      ...(unpaidInterestCents !== undefined ? { unpaidInterestCents } : {}),
      ...(accumulatedCents !== undefined ? { accumulatedCents } : {}),
      ...(!capitalCut && hasInterest(item) ? { capitalEstimated: !!breakdown?.estimated || !!basis.capitalEstimated || later.some(r => r.kind === "payment" && r.status !== "corrected" && !lineage.has(r.id) && r.applications?.some(a => a.commitmentId === item.id && a.breakdown?.estimated)) } : {}) },
      application: { commitmentId: item.id, name: item.name, amountCents: amount, detail: breakdown?.estimated ? "Desglose estimado con las condiciones históricas del pago." : "Importe corregido; capital calculado a partir del total y del desglose informado.", breakdown, coverage,
        ...(capitalCut ? { capitalPreservedById: capitalCut.id } : {}) }, capitalCut };
  });
  const parts = changes.map((change, i) => ({ ...input.parts[i], bankMode: input.parts[i].mode === "historical" ? "auto" as const : input.parts[i].mode === "capital" ? "capital" as const : "known" as const,
    capitalCents: change.application.breakdown?.capitalCents ?? 0, capitalConfirmed: input.parts[i].mode === "capital" }));
  const draft: Draft = { ...root.originalDraft!, ...parts[0], id: input.id, source: account?.id ?? "none", revision: state.revision,
    includedInAdjustmentId: undefined, editingId: undefined, allocations: parts.slice(1), correctionReason: input.reason.trim() };
  const record: PaymentRecord = { id: input.id, kind: "payment", date: root.date, account: account?.name ?? "Sin afectar saldos", accountId: account?.id ?? "none",
    commitment: changes.map(c => c.before.name).join(" + "), amountCents: total, beforeCents: balanceBeforeCents, afterCents: balanceAfterCents,
    shortageCents: cashCut || !account ? 0 : Math.max(0, total - cashBaseline), detail: "Corrección aplicada por diferencias. Los pagos posteriores, las reservas y las condiciones actuales se conservan.",
    applications: changes.map(c => c.application), status: "active", correctsId: payment.id, correctionReason: input.reason.trim(), revision: state.revision + 1,
    originalDraft: draft, before: root.before, correction: { rootPaymentId: root.id, settledOn: localToday(),
      ...(cashEffect ? { cashEffectId: cashEffect.id } : {}), ...(cashCut ? { cashPreservedById: cashCut.id } : {}) } };
  return { record, changes, account, cashCut, balanceBeforeCents, balanceAfterCents, hasLaterPayments: later.some(r => r.kind === "payment" && r.status !== "corrected" && !lineage.has(r.id)) };
}

export const correctPayment = trackedCommand("correctPayment", (state: DemoState, input: PaymentCorrection, revision: number): DemoState => {
  const plan = planPaymentCorrection(state, input, revision);
  return { ...state, revision: state.revision + 1,
    forms: { ...state.forms, [`correction-${input.originalId}`]: undefined },
    accounts: state.accounts.map(a => a.id === plan.account?.id ? { ...a, balanceCents: plan.balanceAfterCents } : a),
    commitments: state.commitments.map(c => plan.changes.find(change => change.before.id === c.id)?.after ?? c),
    records: [...state.records.map(r => r.id === input.originalId ? { ...r, status: "corrected" as const } : r), plan.record] };
});
