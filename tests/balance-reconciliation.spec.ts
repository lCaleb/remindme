import { initialDemo } from "./fixtures/initial-finance";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { adjustBalance, localToday, restoreDemo } from "../src/lib/demo-finance";
import { latestAccountAdjustment } from "../src/lib/balance-reconciliation";
import { recordMovement, type MoneyOperation } from "../src/lib/demo-operations";
import { choose, savedState } from "./helpers/demo";

const movement = (patch: Partial<MoneyOperation> = {}): MoneyOperation => ({
  id: crypto.randomUUID(), kind: "expense", accountId: "bank", targetId: "",
  commitmentId: "", amountCents: 10_000_000, category: "Otros gastos",
  date: "2026-12-01", note: "Histórico ficticio", allowZero: false, ...patch,
});

test("históricos incluidos: ingreso y gasto se guardan sin duplicar el efecto del saldo real", () => {
  const adjusted = adjustBalance(initialDemo(), "bank", 140_000_000);
  const adjustment = latestAccountAdjustment(adjusted, "bank")!;
  const op = movement({ includedInAdjustmentId: adjustment.id });
  const expense = recordMovement(adjusted, op);
  const income = recordMovement(expense, movement({ kind: "income", category: "Salario", includedInAdjustmentId: adjustment.id }));
  expect(income.accounts).toEqual(adjusted.accounts);
  expect(income.commitments).toEqual(adjusted.commitments);
  expect(income.reservations).toEqual(adjusted.reservations);
  expect(income.records.slice(-2).map(r => [r.beforeCents, r.afterCents, r.shortageCents])).toEqual([[140_000_000, 140_000_000, 0], [140_000_000, 140_000_000, 0]]);
  expect(recordMovement(income, op)).toBe(income);
  const current = recordMovement(income, movement({ amountCents: 5_000_000, date: localToday() }));
  expect(current.accounts[0].balanceCents).toBe(135_000_000);
  expect(restoreDemo(JSON.stringify(current))).toEqual(current);
});

test("fecha igual no presume inclusión; gasto mayor al saldo incluido no crea una diferencia nueva", () => {
  const adjusted = adjustBalance(initialDemo(), "bank", 100);
  const adjustment = latestAccountAdjustment(adjusted, "bank")!;
  const included = recordMovement(adjusted, movement({ amountCents: 50_000_000, includedInAdjustmentId: adjustment.id }));
  expect(included.accounts[0]).toEqual(adjusted.accounts[0]);
  expect(included.records.at(-1)!.shortageCents).toBe(0);
  const regular = recordMovement(adjusted, movement({ date: adjustment.date, amountCents: 50 }));
  expect(regular.accounts[0].balanceCents).toBe(50);
  expect(regular.records.at(-1)!.includedInAdjustmentId).toBeUndefined();
});

test("rechaza otra cuenta, otro tipo, fechas posteriores, corte reemplazado y ajustes antiguos sin identificación", () => {
  const adjusted = adjustBalance(initialDemo(), "bank", 140_000_000);
  const adjustment = latestAccountAdjustment(adjusted, "bank")!;
  const linked = movement({ includedInAdjustmentId: adjustment.id });
  for (const patch of [{ accountId: "cash" }, { kind: "transfer" as const }, { kind: "disbursement" as const }, { includedInAdjustmentId: "missing" }])
    expect(() => recordMovement(adjusted, { ...linked, ...patch })).toThrow();
  const earlier = structuredClone(adjusted);
  earlier.records[0].date = "2026-11-01";
  expect(() => recordMovement(earlier, linked)).toThrow(/posterior/);
  const replaced = adjustBalance(adjusted, "bank", 130_000_000);
  expect(() => recordMovement(replaced, linked)).toThrow(/cambió/);
  const legacy = structuredClone(adjusted);
  delete legacy.records[0].balanceScope;
  delete legacy.records[0].accountId;
  expect(latestAccountAdjustment(legacy, "bank")).toBeUndefined();
  expect(() => recordMovement(legacy, linked)).toThrow();
  expect(adjusted.records).toHaveLength(1);
});

test("recupera evidencia tras otro corte y rechaza enlaces históricos corruptos", () => {
  const adjusted = adjustBalance(initialDemo(), "bank", 140_000_000);
  const linked = recordMovement(adjusted, movement({ includedInAdjustmentId: adjusted.records[0].id }));
  const later = adjustBalance(linked, "bank", 180_000_000);
  expect(restoreDemo(JSON.stringify(later))).toEqual(later);
  for (const patch of [{ includedInAdjustmentId: "missing" }, { afterCents: 1 }, { accountId: "cash" }, { kind: "transfer" }]) {
    const corrupt = structuredClone(later);
    Object.assign(corrupt.records[1], patch);
    expect(() => restoreDemo(JSON.stringify(corrupt))).toThrow(/incluido/);
  }
});

for (const width of [390, 1440]) {
  test(`${width}: desde Mi dinero, actualizar saldo y registrar gasto incluido conserva el saldo al recargar`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("link", { name: "Mi dinero", exact: true }).click();
    const bank = page.getByRole("region", { name: "Bancolombia", exact: true });
    await bank.getByText("Actualizar saldo real", { exact: true }).click();
    await page.getByLabel("Saldo real de Bancolombia", { exact: true }).fill("1400000");
    await bank.getByRole("button", { name: "Guardar saldo real", exact: true }).click();
    await expect(bank.getByText("Saldo real actualizado", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Registrar salida", exact: true }).click();
    await page.getByLabel("Importe del movimiento", { exact: true }).fill("100000");
    await choose(page, "Categoría", "Otros gastos");
    await page.getByLabel("Fecha del movimiento", { exact: true }).fill("2026-12-01");
    await page.getByText("¿Este movimiento ya estaba en tu saldo real?", { exact: true }).click();
    await page.getByRole("checkbox", { name: "Ya estaba incluido: guardar sin cambiar el saldo", exact: true }).check();
    await page.getByRole("button", { name: "Revisar movimiento", exact: true }).click();
    await expect(page.getByText("Sin volver a cambiar el saldo", { exact: true })).toBeVisible();
    const result = page.getByText("Saldo resultante", { exact: true }).locator("..");
    await expect(result).toContainText("1.400.000");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
    await page.getByRole("button", { name: "Confirmar movimiento", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Movimiento registrado.", exact: true })).toBeVisible();
    const saved = await savedState(page);
    expect(saved.accounts[0].balanceCents).toBe(140_000_000);
    expect(saved.records.at(-1)!.includedInAdjustmentId).toBe(saved.records[0].id);
    await page.getByRole("link", { name: "Volver a Mi dinero", exact: true }).click();
    await expect(page).toHaveURL(/\/mi-dinero$/);
    await page.reload();
    await expect(page.getByText(/Ya estaba incluido en el saldo real: se guarda en el historial/)).toBeVisible();
    expect((await savedState(page)).accounts[0].balanceCents).toBe(140_000_000);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
