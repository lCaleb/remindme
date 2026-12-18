import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { emptyFinance } from "../src/lib/empty-finance";
import { adjustBalance, beginCorrection, confirmPayment, newDraft, restoreDemo, type Commitment, type DemoState } from "../src/lib/demo-finance";
import { adjustCommitmentFinance, recordMovement } from "../src/lib/demo-operations";
import { correctPayment, correctionDefaults, planPaymentCorrection, type PaymentCorrection } from "../src/lib/payment-correction";
import { commitmentPaymentTotals } from "../src/lib/commitment-interest";
import { decodeFinance, encodeFinance } from "../src/lib/finance-wire";
import { savedState } from "./helpers/demo";

function setup(interest = true) {
  const state = emptyFinance();
  state.categories = ["General"];
  state.accounts = [{ id: randomUUID(), name: "Cuenta ficticia", kind: "bank", balanceCents: 200_000_000, updated: "2026-10-01", reconciled: true }];
  state.commitments = [{ id: randomUUID(), name: "Deuda ficticia", kind: "debt", interestBearing: interest, pinned: true,
    capitalCents: interest ? 400_000_000 : 0, pendingBreakdownCents: 0,
    ...(interest ? { interestRates: [{ percent: 2, period: "monthly", effectiveFrom: "2026-10-01" } as const], interestThrough: "2026-10-01" } : {}),
    installments: [{ date: "2026-11-01", remainingCents: 50_000_000 }, { date: "2026-12-01", remainingCents: 50_000_000 }] }];
  return state;
}
function pay(state: DemoState, amountCents: number, date = "2026-11-01", source = state.accounts[0].id) {
  return confirmPayment({ ...state, draft: { ...newDraft(state, state.commitments[0].id), amountCents, date, source, savedAt: `${date}T12:00:00Z` } }, true);
}
function input(state: DemoState, recordIndex = 0, amountCents = 40_000_000): PaymentCorrection {
  const original = state.records[recordIndex];
  return { id: randomUUID(), originalId: original.id, reason: "Importe real", parts: correctionDefaults(original).map(p => ({ ...p, amountCents })) };
}
function movement(state: DemoState, kind: "income" | "expense", amountCents: number) {
  return recordMovement(state, { id: randomUUID(), kind, accountId: state.accounts[0].id, targetId: "", commitmentId: "", amountCents, category: "General", date: "2026-12-01", note: "", allowZero: false });
}

test("condiciones históricas, capital automático y pagos posteriores intactos", () => {
  const first = pay(setup(), 50_000_000);
  let state = pay(first, 30_000_000, "2026-12-01");
  const laterPayment = structuredClone(state.records[1]);
  state = adjustCommitmentFinance(state, state.commitments[0].id, { kind: "rate", rate: { percent: 5, period: "monthly", effectiveFrom: "2026-12-01" } }, state.revision);
  const plan = planPaymentCorrection(state, input(state), state.revision);
  expect(plan.record.applications![0].breakdown).toEqual({ capitalCents: 32_000_000, interestCents: 8_000_000, chargesCents: 0, estimated: true });
  const request = input(state); request.parts[0] = { ...request.parts[0], mode: "confirmed", interestCents: 5_000_000 };
  const next = correctPayment(state, request, state.revision);
  expect(next.accounts[0].balanceCents).toBe(state.accounts[0].balanceCents + 10_000_000);
  expect(next.commitments[0].capitalCents).toBe(state.commitments[0].capitalCents + 7_000_000);
  expect(next.commitments[0].interestRates).toEqual(state.commitments[0].interestRates);
  expect(next.commitments[0].interestThrough).toBe("2026-12-01");
  expect(next.records[1]).toEqual(laterPayment);
  expect(next.reservations).toEqual(state.reservations);
  expect(commitmentPaymentTotals(next, next.commitments[0].id)).toMatchObject({ paid: 70_000_000, capital: 35_000_000, interest: 5_000_000 });
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
  expect(decodeFinance(encodeFinance(next))).toEqual(next);
  expect(() => beginCorrection(next, next.records.at(-1)!.id)).toThrow();
});

test("un saldo real posterior conserva el saldo actual, incluidos egresos posteriores al corte", () => {
  let state = pay(setup(), 50_000_000);
  state = adjustBalance(state, state.accounts[0].id, 90_000_000);
  state = movement(state, "expense", 10_000_000);
  const before = structuredClone(state.records.slice(1));
  const plan = planPaymentCorrection(state, input(state), state.revision);
  expect(plan.cashCut?.balanceScope).toBe("account");
  const next = correctPayment(state, input(state), state.revision);
  expect(next.accounts[0].balanceCents).toBe(80_000_000);
  expect(next.records.slice(1, -1)).toEqual(before);
});

test("capital verificado después del pago no se sustituye por su fotografía anterior", () => {
  let state = pay(setup(), 50_000_000);
  state = adjustCommitmentFinance(state, state.commitments[0].id, { kind: "balance", capitalCents: 350_000_000, effectiveFrom: "2026-11-01" }, state.revision);
  state = pay(state, 30_000_000, "2026-12-01");
  const next = correctPayment(state, input(state), state.revision);
  expect(next.commitments[0].capitalCents).toBe(state.commitments[0].capitalCents);
  expect(next.records.at(-1)!.applications![0].capitalPreservedById).toBe(state.records[1].id);
  expect(next.records[2]).toEqual(state.records[2]);
});

test("correcciones sucesivas conservan la raíz, los cortes y el desglose informado", () => {
  let state = pay(setup(), 50_000_000);
  const request = input(state); request.parts[0] = { ...request.parts[0], mode: "confirmed", interestCents: 5_000_000 };
  state = correctPayment(state, request, state.revision);
  state = adjustBalance(state, state.accounts[0].id, 100_000_000);
  const second = input(state, 1, 45_000_000);
  expect(second.parts[0].interestCents).toBe(5_000_000);
  state = correctPayment(state, second, state.revision);
  expect(state.accounts[0].balanceCents).toBe(100_000_000);
  expect(state.commitments[0].capitalCents).toBe(360_000_000);
  expect(state.records.at(-1)!.correction?.rootPaymentId).toBe(state.records[0].id);
  expect(restoreDemo(JSON.stringify(state))).toEqual(state);
});

test("la falta de saldo antigua nunca se descuenta de nuevos ingresos", () => {
  const initial = setup(); initial.accounts[0].balanceCents = 10_000_000;
  let state = pay(initial, 50_000_000);
  state = movement(state, "income", 90_000_000);
  const next = correctPayment(state, input(state), state.revision);
  expect(next.accounts[0].balanceCents).toBe(90_000_000);
  expect(next.records.at(-1)!.shortageCents).toBe(30_000_000);
});

test("salida asociada después: corregir la diferencia sin otra salida ni otro abono", () => {
  let state = pay(setup(), 50_000_000, "2026-11-01", "none");
  state = recordMovement(state, { id: randomUUID(), kind: "expense", accountId: state.accounts[0].id, paymentId: state.records[0].id, targetId: "", commitmentId: "", amountCents: 50_000_000, category: "General", date: "2026-11-01", note: "", allowZero: false });
  const expense = structuredClone(state.records[1]);
  const next = correctPayment(state, input(state), state.revision);
  expect(next.accounts[0].balanceCents).toBe(160_000_000);
  expect(next.records[1]).toEqual(expense);
  expect(next.records.at(-1)!.accountId).toBe(state.accounts[0].id);
  expect(next.records.filter(r => r.kind === "expense")).toHaveLength(1);
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
});

test("solo reabre la cobertura de su propia cuota; no inventa capital en compromisos por cuotas", () => {
  let state = pay(setup(false), 50_000_000);
  state = pay(state, 30_000_000, "2026-12-01");
  const next = correctPayment(state, input(state), state.revision);
  expect(next.commitments[0].installments.map(i => i.remainingCents)).toEqual([10_000_000, 20_000_000]);
  expect(next.commitments[0].capitalCents).toBe(0);
  expect(next.records[1]).toEqual(state.records[1]);
  const again = correctPayment(next, input(next, 2, 45_000_000), next.revision);
  expect(again.commitments[0].installments.map(i => i.remainingCents)).toEqual([5_000_000, 20_000_000]);
});

test("compatibilidad sin cobertura, tasa desconocida, reservas y ahorro", () => {
  let state = pay(setup(), 50_000_000);
  delete state.records[0].applications![0].coverage;
  state.reservations = [{ id: randomUUID(), accountId: state.accounts[0].id, commitmentId: state.commitments[0].id, amountCents: 5_000_000, date: "2026-12-01" }];
  const next = correctPayment(state, input(state), state.revision);
  expect(next.commitments[0].installments[0].remainingCents).toBe(10_000_000);
  expect(next.reservations).toEqual(state.reservations);
  const unknown = setup(); unknown.commitments[0].interestRates![0].percent = null;
  state = pay(unknown, 50_000_000);
  expect(planPaymentCorrection(state, input(state), state.revision).record.applications![0].breakdown).toMatchObject({ interestCents: null, capitalCents: 40_000_000, estimated: true });
  const saving = setup(false); saving.commitments[0].kind = "saving"; saving.commitments[0].accumulatedCents = 0;
  state = pay(saving, 50_000_000);
  state = pay(state, 30_000_000, "2026-12-01");
  expect(correctPayment(state, input(state), state.revision).commitments[0].accumulatedCents).toBe(70_000_000);
});

test("rechaza revisiones obsoletas y datos inválidos sin tocar el estado", () => {
  const state = pay(setup(), 50_000_000), before = structuredClone(state);
  const request = input(state);
  expect(() => correctPayment(state, request, state.revision - 1)).toThrow(/cambiaron/);
  request.parts[0].amountCents = 0;
  expect(() => correctPayment(state, request, state.revision)).toThrow(/importes/);
  request.parts[0] = { ...request.parts[0], amountCents: 4_000_000, mode: "confirmed", interestCents: 5_000_000 };
  expect(() => correctPayment(state, request, state.revision)).toThrow(/superar/);
  expect(state).toEqual(before);
});

test("al corregir un pago parcial no desaparecen los intereses pendientes estimados", () => {
  const state = pay(setup(), 50_000_000);
  const next = correctPayment(state, input(state, 0, 5_000_000), state.revision);
  expect(next.commitments[0]).toMatchObject({ capitalCents: 400_000_000, unpaidInterestCents: 3_000_000 });
  expect(next.records.at(-1)!.applications![0].breakdown).toMatchObject({ capitalCents: 0, interestCents: 5_000_000, estimated: true });
});

test("tasa anual equivalente; no aplica la tasa actual al pago anterior", () => {
  const initial = setup();
  initial.commitments[0].interestRates![0] = { period: "annual", percent: (1.02 ** 12 - 1) * 100, effectiveFrom: "2026-10-01" };
  const state = pay(initial, 50_000_000);
  expect(planPaymentCorrection(state, input(state), state.revision).record.applications![0].breakdown?.interestCents).toBe(8_000_000);
});

test("abono a capital conserva su modalidad; no cubre cuotas ni pide cálculos", () => {
  const initial = setup();
  const state = confirmPayment({ ...initial, draft: { ...newDraft(initial, initial.commitments[0].id), amountCents: 50_000_000, date: "2026-11-01", bankMode: "capital", capitalConfirmed: true, source: initial.accounts[0].id } }, false);
  const next = correctPayment(state, input(state), state.revision);
  expect(next.commitments[0].capitalCents).toBe(360_000_000);
  expect(next.commitments[0].installments).toEqual(state.commitments[0].installments);
  expect(next.records.at(-1)!.applications![0].breakdown).toMatchObject({ capitalCents: 40_000_000, interestCents: 0 });
});

test("pago incluido en saldo real y reparto entre compromisos conserva ambos efectos independientes", () => {
  let initial = setup();
  const other: Commitment = { ...structuredClone(initial.commitments[0]), id: randomUUID(), name: "Otra deuda", interestRates: undefined, interestThrough: undefined, interestBearing: false, capitalCents: 0 };
  initial.commitments.push(other);
  initial = adjustBalance(initial, initial.accounts[0].id, 180_000_000);
  const cut = initial.records[0];
  const draft = { ...newDraft(initial, initial.commitments[0].id), amountCents: 50_000_000, date: "2026-11-01", source: initial.accounts[0].id, includedInAdjustmentId: cut.id,
    allocations: [{ ...newDraft(initial, other.id), amountCents: 20_000_000 }] };
  const state = confirmPayment({ ...initial, draft }, false);
  const request = input(state, 1);
  request.parts = request.parts.toReversed();
  request.parts.find(p => p.commitmentId === other.id)!.amountCents = 10_000_000;
  const next = correctPayment(state, request, state.revision);
  expect(next.accounts[0].balanceCents).toBe(180_000_000);
  expect(next.records.at(-1)!.amountCents).toBe(50_000_000);
  expect(next.commitments.find(c => c.id === other.id)!.installments[0].remainingCents).toBe(40_000_000);
  expect(next.commitments[0].capitalCents).toBe(368_000_000);
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
});

for (const width of [390, 1440]) test(`historial a corrección, solo total y modal reusable a ${width}px`, async ({ page }) => {
  let state = pay(setup(), 50_000_000); state = pay(state, 30_000_000, "2026-12-01");
  state = adjustBalance(state, state.accounts[0].id, 90_000_000);
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  await page.evaluate(value => localStorage.setItem("remindme.demo.v1", JSON.stringify(value)), state);
  await page.goto(`/compromisos/${state.commitments[0].id}`);
  await page.getByRole("link", { name: "Corregir este pago" }).last().click();
  await expect(page.getByRole("heading", { name: "Corregir un pago" })).toBeVisible();
  await page.getByLabel("¿Cuánto pagaste realmente?").fill("400000");
  await expect(page.getByText("Desglose estimado", { exact: true })).toBeVisible();
  expect(await page.getByLabel("Capital", { exact: true }).count()).toBe(0);
  await page.getByRole("button", { name: "Editar intereses y cargos" }).click();
  await page.getByLabel("Intereses informados por el banco").fill("50000");
  await page.getByRole("button", { name: "Usar desglose del banco" }).click();
  await expect(page.getByText("Desglose informado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Revisar corrección" }).click();
  await expect(page.getByText("Tu saldo real se conserva", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Confirmar corrección" }).click();
  await expect(page.getByRole("heading", { name: "Corrección confirmada." })).toBeVisible();
  const actual = await savedState(page);
  expect(actual.accounts[0].balanceCents).toBe(90_000_000);
  expect(actual.records[1]).toEqual(state.records[1]);
  expect(actual.records.at(-1)!.applications![0].breakdown?.capitalCents).toBe(35_000_000);
  await page.reload();
  expect((await savedState(page)).records.at(-1)!.correctsId).toBe(state.records[0].id);
});
