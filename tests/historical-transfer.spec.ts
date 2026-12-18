import { test, expect } from "@playwright/test";
import { initialDemo } from "./fixtures/initial-finance";
import { adjustBalance, localToday, restoreDemo } from "../src/lib/demo-finance";
import { recordMovement } from "../src/lib/demo-operations";
import { latestAccountAdjustment } from "../src/lib/balance-reconciliation";
import { DEMO_KEY } from "../src/lib/demo-finance";
import { savedState } from "./helpers/demo";

for (const sourceIncluded of [false, true]) for (const targetIncluded of [false, true]) {
  test(`transferencia histórica: origen incluido=${sourceIncluded}, destino incluido=${targetIncluded}`, () => {
    const base = adjustBalance(adjustBalance(initialDemo(), "bank", 100000000), "cash", 50000000);
    const operation = { id: crypto.randomUUID(), kind: "transfer" as const, accountId: "bank", targetId: "cash", commitmentId: "", category: "", note: "", date: localToday(), amountCents: 20000000, allowZero: false,
      includedInAdjustmentId: sourceIncluded ? latestAccountAdjustment(base, "bank")!.id : undefined,
      targetIncludedInAdjustmentId: targetIncluded ? latestAccountAdjustment(base, "cash")!.id : undefined };
    const result = recordMovement(base, operation);
    expect(result.accounts.find(a => a.id === "bank")!.balanceCents).toBe(sourceIncluded ? 100000000 : 80000000);
    expect(result.accounts.find(a => a.id === "cash")!.balanceCents).toBe(targetIncluded ? 50000000 : 70000000);
    expect(result.records).toHaveLength(base.records.length + 1);
    expect(recordMovement(result, operation)).toEqual(result);
    expect(restoreDemo(JSON.stringify(result))).toEqual(result);
    expect(result.commitments).toEqual(base.commitments);
    expect(() => recordMovement(base, { ...operation, targetIncludedInAdjustmentId: latestAccountAdjustment(base, "bank")!.id })).toThrow(/cuenta|saldo/);
  });
}

test("iPhone: revisa ambos saldos y registra transferencia ya incluida sin moverlos", async ({ page }) => {
  const base = adjustBalance(adjustBalance(initialDemo(), "bank", 100000000), "cash", 50000000);
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: DEMO_KEY, state: base });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/mi-dinero/movimiento?tipo=transfer");
  await page.getByRole("textbox", { name: "Importe" }).fill("200000");
  await page.getByText("¿Este movimiento ya estaba en tu saldo real?", { exact: true }).click();
  await page.getByRole("checkbox", { name: "El saldo de origen ya incluye la transferencia: no descontar otra vez" }).check();
  await page.getByText("¿El saldo de destino ya incluye esta transferencia?", { exact: true }).click();
  await page.getByRole("checkbox", { name: "El saldo de destino ya la incluye: no sumar otra vez" }).check();
  await page.getByRole("button", { name: "Revisar movimiento" }).click();
  await expect(page.getByText("Origen: se conserva el saldo", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await expect(page.getByRole("heading", { name: "Movimiento registrado." })).toBeVisible();
  const stored = await savedState(page);
  expect(stored.accounts.find(a => a.id === "bank")!.balanceCents).toBe(100000000);
  expect(stored.accounts.find(a => a.id === "cash")!.balanceCents).toBe(50000000);
});
