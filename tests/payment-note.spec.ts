import { test, expect } from "@playwright/test";
import { initialDemo } from "./fixtures/initial-finance";
import { newDraft, localToday, restoreDemo } from "../src/lib/demo-finance";
import { recordPaymentNote, type PaymentNote } from "../src/lib/historical-payment-note";
import { commitmentPaymentTotals } from "../src/lib/commitment-interest";
import { savedState } from "./helpers/demo";

test("antecedente desconocido: historial sin efectos ni capital/intereses inventados", () => {
  const state = initialDemo();
  state.draft = newDraft(state, "card");
  const input: PaymentNote = { id: crypto.randomUUID(), commitmentId: "card", date: localToday(), amountCents: 35000000, note: "Incluido antes de empezar", alreadyIncluded: true, draftId: state.draft.id };
  const next = recordPaymentNote(state, input, state.revision);
  expect(next.accounts).toEqual(state.accounts); expect(next.commitments).toEqual(state.commitments); expect(next.reservations).toEqual(state.reservations);
  expect(next.draft).toBeNull(); expect(next.records[0].kind).toBe("payment_note");
  expect(commitmentPaymentTotals(next, "card")).toEqual(commitmentPaymentTotals(state, "card"));
  expect(restoreDemo(JSON.stringify(next))).toEqual(next);
  expect(() => recordPaymentNote(state, { ...input, alreadyIncluded: false }, state.revision)).toThrow();
  expect(() => recordPaymentNote(state, { ...input, draftId: "other" }, state.revision)).toThrow(/borrador/);
  const split = structuredClone(state);
  split.draft!.allocations = [newDraft(split, "large")];
  expect(() => recordPaymentNote(split, input, split.revision)).toThrow(/repartido/);
});

test("antecedente desde Registrar pago: explica qué se conserva y guarda solo historial", async ({ page }) => {
  await page.goto("/pagos?compromiso=card");
  await page.getByText("¿Es un pago antiguo?", { exact: true }).click();
  await page.getByRole("button", { name: "La deuda ya lo incluye, pero no veo el pago" }).click();
  await page.getByRole("textbox", { name: "Importe del pago anterior", exact: true }).fill("350000");
  await page.getByRole("checkbox", { name: /Confirmo que los saldos/ }).check();
  await page.getByRole("button", { name: "Revisar antecedente" }).click();
  await expect(page.getByText("Se conservan", { exact: true })).toHaveCount(2);
  const before = await savedState(page);
  await page.getByRole("button", { name: "Guardar solo en el historial" }).click();
  await expect(page.getByRole("heading", { name: "Antecedente guardado." })).toBeVisible();
  const after = await savedState(page);
  expect(after.accounts).toEqual(before.accounts); expect(after.commitments).toEqual(before.commitments);
  expect(after.records.at(-1)?.kind).toBe("payment_note");
  await page.getByRole("link", { name: "Ver historial del compromiso" }).click();
  await expect(page.getByText(/Antecedente informativo\. Este pago ya estaba incluido/)).toBeVisible();
});
