import { initialDemo } from "./fixtures/initial-finance";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { adjustBalance, beginCorrection, confirmPayment, newDraft, paymentError, restoreDemo } from "../src/lib/demo-finance";
import { commitmentPaymentTotals } from "../src/lib/commitment-interest";
import { choose, savedState } from "./helpers/demo";
import { DEMO_KEY } from "../src/lib/demo-finance";

test("corrección incluida desde el historial: sustituye cuotas y conserva la cuenta", async ({ page }) => {
  const adjusted = adjustBalance(initialDemo(), "bank", 140000000);
  adjusted.draft = { ...newDraft(adjusted, "large"), includedInAdjustmentId: adjusted.records[0].id };
  const paid = confirmPayment(adjusted, false);
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: DEMO_KEY, state: paid });
  await page.goto("/compromisos/large");
  await page.getByRole("button", { name: "Corregir este pago", exact: true }).click();
  await page.getByRole("button", { name: "Revisar borrador", exact: true }).click();
  await page.getByRole("textbox", { name: "¿Cuánto pagaste?", exact: true }).fill("250000");
  await page.getByRole("textbox", { name: "Motivo de la corrección" }).fill("Importe correcto del comprobante");
  await expect(page.getByRole("combobox", { name: "¿De dónde salió?", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro", exact: true }).click();
  await expect(page.getByText("Corrección confirmada", { exact: true })).toBeVisible();
  const state = await savedState(page);
  expect(state.accounts.find(a => a.id === "bank")!.balanceCents).toBe(140000000);
  expect(state.records[1].status).toBe("corrected");
  expect(state.commitments[0].installments[0].remainingCents).toBe(25000000);
});

test("cuenta ya incluye el pago: capital e intereses se aplican una vez, sin otro descuento", () => {
  const state = adjustBalance(initialDemo(), "bank", 140_000_000);
  const original = structuredClone(state);
  state.draft = { ...newDraft(state, "card"), date: "2026-12-05", bankMode: "known", capitalCents: 22_000_000, interestCents: 7_400_000, chargesCents: 1_000_000, includedInAdjustmentId: state.records[0].id };
  const paid = confirmPayment(state, false);
  expect(paid.accounts).toEqual(original.accounts);
  expect(paid.commitments[2].capitalCents).toBe(357_823_900);
  expect(paid.records.at(-1)).toMatchObject({ amountCents: 30_400_000, beforeCents: 140_000_000, afterCents: 140_000_000, shortageCents: 0, includedInAdjustmentId: original.records[0].id });
  expect(commitmentPaymentTotals(paid, "card")).toMatchObject({ paid: 30_400_000, capital: 22_000_000, interest: 7_400_000 });
  expect(confirmPayment({ ...paid, draft: state.draft }, false).accounts).toEqual(paid.accounts);
  expect(confirmPayment({ ...paid, draft: state.draft }, false).records).toEqual(paid.records);
  expect(restoreDemo(JSON.stringify(adjustBalance(paid, "bank", 180_000_000))).records[1]).toEqual(paid.records[1]);
});

test("reparto incluido y saldo cero: aplica cuotas sin fabricar faltante ni otra salida", () => {
  const state = adjustBalance(initialDemo(), "bank", 0);
  state.draft = { ...newDraft(state, "large"), amountCents: 75_000_000, includedInAdjustmentId: state.records[0].id, allocations: [{ ...newDraft(state, "small"), amountCents: 10_000_000 }] };
  const next = confirmPayment(state, false);
  expect(next.accounts).toEqual(state.accounts);
  expect(next.records.at(-1)!.amountCents).toBe(85_000_000);
  expect(next.records.at(-1)!.shortageCents).toBe(0);
  expect(next.commitments[0].installments.slice(0, 2).map(r => r.remainingCents)).toEqual([0, 25_000_000]);
  expect(next.commitments[1].installments[0].remainingCents).toBe(10_000_000);
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
});

test("rechaza cuenta/corte incompatibles, fecha posterior y correcciones que podrían deshacer un saldo absoluto", () => {
  const state = adjustBalance(initialDemo(), "bank", 140_000_000);
  const draft = { ...newDraft(state, "large"), includedInAdjustmentId: state.records[0].id };
  for (const patch of [{ source: "none" }, { source: "cash" }, { includedInAdjustmentId: "missing" }])
    expect(paymentError(state, { ...draft, ...patch })).toBeTruthy();
  const earlier = structuredClone(state); earlier.records[0].date = "2026-12-01";
  expect(paymentError(earlier, { ...draft, date: "2026-12-02" })).toMatch(/posterior/);
  const replaced = adjustBalance(state, "bank", 150_000_000);
  expect(paymentError(replaced, { ...draft, revision: replaced.revision })).toMatch(/cambió/);
  const paid = confirmPayment({ ...state, draft }, false);
  const correction = beginCorrection(paid, paid.records[1].id);
  correction.draft = { ...correction.draft!, amountCents: 25000000, correctionReason: "Importe real corregido" };
  const corrected = confirmPayment(correction, false);
  expect(corrected.accounts).toEqual(paid.accounts);
  expect(corrected.commitments[0].installments[0].remainingCents).toBe(25000000);
  expect(corrected.records[1].status).toBe("corrected");
  expect(restoreDemo(JSON.stringify(corrected))).toEqual(corrected);
  expect(() => beginCorrection(adjustBalance(paid, "bank", 150000000), paid.records[1].id)).toThrow(/posteriores/);
  expect(paymentError(paid, { ...draft, includedInAdjustmentId: undefined, id: "correction", editingId: paid.records[1].id, correctionReason: "Prueba", revision: paid.revision })).toBeTruthy();
  const corrupt = structuredClone(paid); corrupt.records[1].originalDraft!.includedInAdjustmentId = "missing";
  expect(() => restoreDemo(JSON.stringify(corrupt))).toThrow(/evidencia/);
});

for (const width of [390, 1440]) {
  test(`${width}: desde Mi dinero aplica pago histórico sin descontar; consultar el registrado no repite efectos`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("link", { name: "Mi dinero", exact: true }).click();
    const bank = page.getByRole("region", { name: "Bancolombia", exact: true });
    await bank.getByText("Actualizar saldo real", { exact: true }).click();
    await page.getByLabel("Saldo real de Bancolombia", { exact: true }).fill("1400000");
    await bank.getByRole("button", { name: "Guardar saldo real", exact: true }).click();
    await page.getByRole("link", { name: "Compromisos", exact: true }).click();
    await page.getByRole("link", { name: "Tarjeta bancaria", exact: true }).click();
    await page.getByRole("link", { name: "Registrar pago", exact: true }).click();
    await choose(page, "¿Cómo se distribuye este pago?", "Cuota con capital, intereses y cargos");
    await page.getByLabel("Capital", { exact: true }).fill("220000");
    await page.getByLabel("Intereses", { exact: true }).fill("74000");
    await page.getByLabel("Seguros y otros cargos", { exact: true }).fill("10000");
    await page.getByLabel("Fecha del pago", { exact: true }).fill("2026-12-05");
    await page.getByText("¿Es un pago antiguo?", { exact: true }).click();
    const beforeUncertain = await savedState(page);
    await page.getByRole("button", { name: "La deuda ya lo incluye, pero no veo el pago", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Este pago ya está incluido.", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirmar registro", exact: true })).toHaveCount(0);
    expect(await savedState(page)).toEqual(beforeUncertain);
    await page.getByRole("button", { name: "Volver a los datos del pago", exact: true }).click();
    await page.getByText("¿Es un pago antiguo?", { exact: true }).click();
    await page.getByRole("checkbox", { name: /Ya estaba en el saldo real del/ }).check();
    await page.getByLabel("Fecha del pago", { exact: true }).fill("2026-12-04");
    await expect(page.getByRole("checkbox", { name: /Ya estaba en el saldo real del/ })).not.toBeChecked();
    await choose(page, "¿De dónde salió?", /Efectivo/);
    expect((await savedState(page)).draft!.includedInAdjustmentId).toBeUndefined();
    await choose(page, "¿De dónde salió?", /Bancolombia/);
    await page.getByRole("checkbox", { name: /Ya estaba en el saldo real del/ }).check();
    await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
    await expect(page.getByText("Solo cambia lo pendiente del compromiso", { exact: true })).toBeVisible();
    const balance = page.getByText("Saldo después del pago", { exact: true }).locator("..");
    await expect(balance).toContainText("1.400.000");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
    await page.getByRole("button", { name: "Confirmar registro", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Un pago menos, un respiro más.", exact: true })).toBeVisible();
    const paid = await savedState(page);
    expect(paid.accounts[0].balanceCents).toBe(140_000_000);
    expect(paid.commitments[2].capitalCents).toBe(357_823_900);
    await page.goto("/pagos?compromiso=card");
    await page.getByText("¿Es un pago antiguo?", { exact: true }).click();
    await choose(page, "Consultar un pago que ya registré", /^Registro 1/);
    await expect(page.getByRole("heading", { name: "Este pago ya estaba registrado.", exact: true })).toBeVisible();
    expect(await savedState(page)).toEqual(paid);
    await expect(page.getByRole("button", { name: "Confirmar registro", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
