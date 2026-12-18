import { test, expect } from "@playwright/test";
import { initialDemo } from "./fixtures/initial-finance";
import { DEMO_KEY, newDraft, confirmPayment, localToday, restoreDemo } from "../src/lib/demo-finance";
import { recordMovement } from "../src/lib/demo-operations";
import { savedState } from "./helpers/demo";

test("asociación tardía descuenta solo la cuenta y no vuelve a aplicar la deuda", () => {
  const start = initialDemo(); start.draft = { ...newDraft(start, "large"), source: "none" };
  const paid = confirmPayment(start, false), payment = paid.records[0];
  const expense = { id: crypto.randomUUID(), kind: "expense" as const, paymentId: payment.id, accountId: "bank", targetId: "", commitmentId: "", category: paid.categories[0], note: "", date: localToday(), amountCents: payment.amountCents, allowZero: false };
  const linked = recordMovement(paid, expense);
  expect(linked.commitments).toEqual(paid.commitments);
  expect(linked.accounts[0].balanceCents).toBe(paid.accounts[0].balanceCents - payment.amountCents);
  expect(linked.records[0]).toEqual(payment); expect(linked.records[1].linkedPaymentId).toBe(payment.id);
  expect(restoreDemo(JSON.stringify(linked))).toEqual(linked);
  expect(() => recordMovement(linked, { ...expense, id: crypto.randomUUID() })).toThrow(/asociada/);
  expect(() => recordMovement(paid, { ...expense, amountCents: payment.amountCents - 1 })).toThrow(/importe/);
});

test("desde historial asocia la cuenta a un pago sin origen sin repetir cuotas", async ({ page }) => {
  const state = initialDemo(); state.draft = { ...newDraft(state, "large"), source: "none" };
  const paid = confirmPayment(state, false);
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: DEMO_KEY, state: paid });
  await page.goto("/compromisos/large");
  await page.getByRole("link", { name: "Asociar la salida de mi cuenta" }).click();
  await expect(page.getByRole("textbox", { name: "Importe del movimiento" })).toBeDisabled();
  await page.getByRole("button", { name: "Revisar movimiento" }).click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await expect(page.getByRole("heading", { name: "Movimiento registrado." })).toBeVisible();
  const saved = await savedState(page);
  expect(saved.commitments).toEqual(paid.commitments);
  expect(saved.records.at(-1)?.linkedPaymentId).toBe(paid.records[0].id);
});
