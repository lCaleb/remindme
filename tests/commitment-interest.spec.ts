import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { calculateInterest, commitmentPaymentTotals, monthlyRate } from "../src/lib/commitment-interest";
import { adjustCommitmentFinance, saveCommitment } from "../src/lib/demo-operations";
import { beginCorrection, confirmPayment, localToday, newDraft, paymentError, restoreDemo, type Commitment } from "../src/lib/demo-finance";
import { expandSchedule } from "../src/lib/demo-schedule";
import { choose, savedState } from "./helpers/demo";

function loan(): Commitment {
  return { id: "loan", name: "Crédito ficticio", kind: "bank", pinned: false,
    capitalCents: 400_000_000, pendingBreakdownCents: 0,
    interestRates: [{ percent: 2, period: "monthly", effectiveFrom: "2026-11-07" }],
    installments: [{ date: "2026-12-07", remainingCents: 35_000_000 }],
    schedule: { mode: "recurring", unknownCount: true, start: "2026-12-07", end: null, days: [7], amountCents: 35_000_000, exceptions: [] },
  };
}
function setup() {
  const state = initialDemo();
  state.commitments = [loan()];
  state.draft = { ...newDraft(state, "loan"), date: "2026-12-07", source: "none" };
  return state;
}

test("2 % mensual: 80 mil a intereses, 270 mil a capital; solo se reduce capital y se conserva al recargar", () => {
  const state = setup();
  const next = confirmPayment(state, false);
  expect(next.commitments[0].capitalCents).toBe(373_000_000);
  expect(next.records[0].applications![0].breakdown).toEqual({ capitalCents: 27_000_000, interestCents: 8_000_000, chargesCents: 0, estimated: true });
  expect(next.accounts).toEqual(state.accounts);
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
  expect(commitmentPaymentTotals(next, "loan")).toMatchObject({ paid: 35_000_000, estimatedCapital: 27_000_000, estimatedInterest: 8_000_000, capital: 0 });
  expect(confirmPayment(next, false)).toEqual(next);
});

test("E. A. equivalente y tasa cero; coma decimal se admite en el formulario", () => {
  const item = loan();
  item.interestRates![0] = { percent: (1.02 ** 12 - 1) * 100, period: "annual", effectiveFrom: "2026-11-07" };
  expect(monthlyRate(item.interestRates![0])).toBeCloseTo(0.02, 12);
  const state = setup();
  expect(calculateInterest(item, state.draft!, "2026-12-07").interestCents).toBe(8_000_000);
  item.interestRates![0].percent = 0;
  expect(calculateInterest(item, state.draft!, "2026-12-07")).toMatchObject({ capitalCents: 35_000_000, interestCents: 0 });
});

test("sin tasa se descuenta provisionalmente, intereses desconocidos; las cuotas sin número no son capital", () => {
  const state = setup();
  state.commitments[0].interestRates = undefined;
  const next = confirmPayment(state, false);
  expect(next.commitments[0].capitalCents).toBe(365_000_000);
  expect(next.commitments[0].capitalEstimated).toBe(true);
  expect(next.records[0].applications![0].breakdown?.interestCents).toBeNull();
  expect(commitmentPaymentTotals(next, "loan").pending).toBe(35_000_000);
  const expanded = saveCommitment(initialDemo(), loan()).commitments.at(-1)!;
  expect(expanded.capitalCents).toBe(400_000_000);
  expect(expanded.schedule?.end).toBeNull();
  expect(expanded.schedule?.plan).toBeUndefined();
});

test("pagos parciales y mismo día no duplican interés ni capitalizan el pendiente", () => {
  const state = setup();
  state.draft!.amountCents = 3_000_000;
  const next = confirmPayment(state, false);
  expect(next.commitments[0]).toMatchObject({ capitalCents: 400_000_000, unpaidInterestCents: 5_000_000, interestThrough: "2026-12-07" });
  next.draft = { ...newDraft(next, "loan"), source: "none", date: "2026-12-07", amountCents: 10_000_000 };
  const second = confirmPayment(next, false);
  expect(second.commitments[0]).toMatchObject({ capitalCents: 395_000_000, unpaidInterestCents: 0 });
  const future = calculateInterest(second.commitments[0], { ...newDraft(second, "loan"), amountCents: 35_000_000 }, "2027-01-07");
  expect(future.interestCents).toBe(7_900_000);
});

test("cargos separados, fin de mes y abono extraordinario conservan el interés devengado", () => {
  const state = setup();
  state.draft!.chargesCents = 1_000_000;
  const paid = confirmPayment(state, false);
  expect(paid.commitments[0].capitalCents).toBe(374_000_000);
  state.draft = { ...state.draft!, bankMode: "capital", capitalConfirmed: true, amountCents: 10_000_000 };
  const extra = confirmPayment(state, false);
  expect(extra.commitments[0]).toMatchObject({ capitalCents: 390_000_000, unpaidInterestCents: 8_000_000, interestThrough: "2026-12-07" });
  expect(extra.commitments[0].installments.slice(0, state.commitments[0].installments.length)).toEqual(state.commitments[0].installments);
  const item = loan();
  item.interestRates![0].effectiveFrom = "2026-01-31";
  expect(calculateInterest(item, state.draft!, "2026-02-28").unpaidInterestCents).toBe(0);
  expect(calculateInterest(item, { ...state.draft!, amountCents: 35_000_000, chargesCents: 0 }, "2026-02-28").interestCents).toBe(8_000_000);
});

test("cambio de tasa por fecha conserva la parte anterior y los pagos históricos", () => {
  const state = setup();
  const changed = adjustCommitmentFinance(state, "loan", { kind: "rate", rate: { percent: 1, period: "monthly", effectiveFrom: "2026-11-22" } }, state.revision);
  const estimate = calculateInterest(changed.commitments[0], state.draft!, "2026-12-07");
  expect(estimate.interestCents).toBe(6_000_000);
  changed.draft = { ...changed.draft!, revision: changed.revision };
  const paid = confirmPayment(changed, false);
  const original = JSON.stringify(paid.records);
  const updated = adjustCommitmentFinance(paid, "loan", { kind: "rate", rate: { percent: 3, period: "monthly", effectiveFrom: "2026-12-07" } }, paid.revision);
  expect(JSON.stringify(updated.records.slice(0, paid.records.length))).toBe(original);
  expect(() => adjustCommitmentFinance(paid, "loan", { kind: "rate", rate: { percent: 3, period: "monthly", effectiveFrom: "2026-12-06" } }, paid.revision)).toThrow(/anterior/);
});

test("ajustar capital no cuenta como pago, permite subirlo y protege revisión, corrección y otras cuentas", () => {
  const paid = confirmPayment(setup(), false);
  const totals = commitmentPaymentTotals(paid, "loan");
  const adjusted = adjustCommitmentFinance(paid, "loan", { kind: "balance", capitalCents: 380_000_000, effectiveFrom: "2026-12-07" }, paid.revision);
  expect(adjusted.commitments[0]).toMatchObject({ capitalCents: 380_000_000, capitalEstimated: false });
  expect(adjusted.accounts).toEqual(paid.accounts);
  expect(commitmentPaymentTotals(adjusted, "loan")).toEqual(totals);
  expect(() => adjustCommitmentFinance(adjusted, "loan", { kind: "balance", capitalCents: 1, effectiveFrom: "2026-12-07" }, paid.revision)).toThrow(/cambiaron/);
  const correcting = beginCorrection(paid, paid.records[0].id);
  expect(() => adjustCommitmentFinance(correcting, "loan", { kind: "balance", capitalCents: 1, effectiveFrom: "2026-12-07" }, correcting.revision)).toThrow(/corrección/);
  expect(() => saveCommitment(adjusted, { ...adjusted.commitments[0], capitalCents: 100 })).toThrow(/conserva/);
});

test("corrección sustituye el desglose estimado por el real sin duplicar totales", () => {
  let state = confirmPayment(setup(), false);
  state = beginCorrection(state, state.records[0].id);
  state.draft = { ...state.draft!, bankMode: "known", capitalCents: 30_000_000, interestCents: 5_000_000, chargesCents: 0, correctionReason: "Extracto confirmado" };
  const corrected = confirmPayment(state, false);
  expect(corrected.commitments[0].capitalCents).toBe(370_000_000);
  expect(commitmentPaymentTotals(corrected, "loan")).toMatchObject({ capital: 30_000_000, interest: 5_000_000, paid: 35_000_000, estimatedCapital: 0 });
  expect(restoreDemo(JSON.stringify(corrected))).toEqual(corrected);
});

test("reparto automático conserva desglose por deuda y descuenta una sola salida", () => {
  const state = setup();
  state.commitments.push({ ...loan(), id: "other", name: "Otra deuda ficticia", interestRates: undefined });
  state.draft = { ...state.draft!, source: "bank", allocations: [{ ...newDraft(state, "other"), amountCents: 10_000_000 }] };
  const paid = confirmPayment(state, false);
  expect(paid.accounts[0].balanceCents).toBe(125_000_000);
  expect(paid.records[0].amountCents).toBe(45_000_000);
  expect(commitmentPaymentTotals(paid, "loan").estimatedInterest).toBe(8_000_000);
  expect(commitmentPaymentTotals(paid, "other")).toMatchObject({ estimatedCapital: 10_000_000, pending: 10_000_000, paid: 10_000_000 });
  expect(restoreDemo(JSON.stringify(paid))).toEqual(paid);
});

test("límites, importes excesivos, fechas anteriores y datos corruptos no se aplican", () => {
  const state = setup();
  state.draft!.amountCents = 500_000_000;
  expect(paymentError(state, state.draft!)).toMatch(/supera/);
  state.draft!.amountCents = 35_000_000;
  state.draft!.date = "2026-11-06";
  expect(paymentError(state, state.draft!)).toMatch(/fecha/);
  for (const percent of [-1, Infinity, "2", 1001]) {
    const item = loan();
    item.interestRates![0].percent = percent as number;
    expect(() => saveCommitment(initialDemo(), item)).toThrow(/tasa/);
    if (percent !== Infinity) {
      const corrupt = setup(); corrupt.commitments = [item];
      expect(() => restoreDemo(JSON.stringify(corrupt))).toThrow();
    }
  }
  const paid = confirmPayment(setup(), false);
  paid.records[0].applications![0].breakdown!.capitalCents = -1;
  expect(() => restoreDemo(JSON.stringify(paid))).toThrow(/historial/);
});

test("liquidar capital cierra proyección; saldo inicial viejo sin condiciones aún se recupera", () => {
  const state = setup();
  state.draft!.amountCents = 408_000_000;
  const paid = confirmPayment(state, false);
  expect(paid.commitments[0].capitalCents).toBe(0);
  expect(paid.commitments[0].installments.every(r => r.remainingCents === 0)).toBe(true);
  expect(expandSchedule(paid.commitments[0], "2027-12-31").installments).toEqual(paid.commitments[0].installments);
  expect(restoreDemo(JSON.stringify(initialDemo()))).toEqual(initialDemo());
});

for (const width of [390, 1440]) {
  test(`${width}: crear sin número, ajustar tasa en modal, pagar y verificar saldo con historial intacto`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/compromisos/nuevo");
    await page.getByLabel("Nombre del compromiso", { exact: true }).fill("Prueba intereses ficticia");
    await choose(page, "¿Qué debe hacer cada pago?", "Reducir una deuda");
    await page.getByRole("checkbox", { name: "Tiene intereses y cargos", exact: true }).check();
    await expect(page.getByLabel("Aplica desde", { exact: true })).toHaveValue(localToday());
    await page.getByLabel("Capital pendiente", { exact: true }).fill("4000000");
    await page.getByLabel("Tasa de interés (%)", { exact: true }).fill("2,5");
    await choose(page, "Periodo de la tasa", "Efectiva anual (E. A.)");
    await choose(page, "¿Cómo se repite?", "Cuota mensual · no sé cuántas faltan");
    await page.getByLabel("Importe habitual de la cuota", { exact: true }).fill("350000");
    await expect(page.getByRole("combobox", { name: "Número de cuotas o vueltas" })).toHaveCount(0);
    await page.getByRole("button", { name: "Revisar compromiso", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar compromiso", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Prueba intereses ficticia", exact: true })).toBeVisible();
    const before = await savedState(page);
    const id = before.commitments.at(-1)!.id;
    expect(before.commitments.at(-1)!.interestRates![0].percent).toBe(2.5);
    expect(before.commitments.at(-1)!.schedule?.unknownCount).toBe(true);
    await page.getByRole("link", { name: "Registrar pago", exact: true }).click();
    const rateButton = page.getByRole("button", { name: "Ajustar tasa de Prueba intereses ficticia", exact: true });
    await rateButton.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Tasa de interés (%)", { exact: true }).fill("99");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(rateButton).toBeFocused();
    expect((await savedState(page)).commitments.at(-1)!.interestRates![0].percent).toBe(2.5);
    await rateButton.click();
    await expect(dialog.getByLabel("Tasa de interés (%)", { exact: true })).toHaveValue("2,5");
    await choose(page, "Periodo de la tasa", "Mensual efectiva");
    await dialog.getByLabel("Tasa de interés (%)", { exact: true }).fill("2");
    await dialog.getByLabel("Aplica desde", { exact: true }).fill("2026-11-07");
    // Fecha inicial del compromiso aún es hoy: reemplazar la primera tasa admite solo su fecha o posterior.
    await dialog.getByRole("button", { name: "Guardar ajuste", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("anterior");
    await dialog.getByLabel("Aplica desde", { exact: true }).fill(localToday());
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
    await dialog.getByRole("button", { name: "Guardar ajuste", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(rateButton).toBeFocused();
    expect((await savedState(page)).draft).toBeNull();
    await expect(page.getByText("Capital estimado después del pago", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar registro", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Un pago menos, un respiro más." })).toBeVisible();
    const paid = await savedState(page);
    const payment = paid.records.find(r => r.kind === "payment")!;
    expect(payment.applications![0].breakdown?.capitalCents).toBe(35_000_000);
    await page.getByRole("button", { name: "Verificar capital pendiente de Prueba intereses ficticia", exact: true }).click();
    await dialog.getByLabel("Capital que muestra el banco", { exact: true }).fill("3700000");
    await dialog.getByRole("button", { name: "Guardar ajuste", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const adjusted = await savedState(page);
    expect(adjusted.accounts).toEqual(paid.accounts);
    expect(adjusted.records.find(r => r.id === payment.id)).toEqual(payment);
    expect(adjusted.commitments.at(-1)!.capitalCents).toBe(370_000_000);
    await page.goto(`/compromisos/${id}`);
    await expect(page.getByText("Capital abonado estimado", { exact: true })).toBeVisible();
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
