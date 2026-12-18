import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import { newDraft } from "../src/lib/demo-finance";
import { discardPaymentDraft } from "../src/lib/demo-operations";
import { savedState } from "./helpers/demo";

test("descartar solo elimina el borrador esperado y protege uno distinto", () => {
  const state = initialDemo();
  state.draft = newDraft(state, "large");
  const cleared = discardPaymentDraft(state, state.draft.id);
  expect(cleared.draft).toBeNull();
  expect(cleared.accounts).toBe(state.accounts);
  expect(cleared.commitments).toBe(state.commitments);
  expect(cleared.records).toBe(state.records);
  expect(cleared.reservations).toBe(state.reservations);
  expect(cleared.revision).toBe(state.revision);
  expect(() => discardPaymentDraft(state, "otro-borrador")).toThrow(
    /borrador cambió/,
  );
  expect(state.draft).not.toBeNull();
});

for (const width of [390, 1440])
  test(`${width}: Inicio permite conservar o descartar el borrador sin entrar al pago`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pagos?compromiso=large&volver=inicio");
    await page.getByLabel("¿Cuánto pagaste?", { exact: true }).fill("123456");
    await page
      .getByRole("link", { name: "Volver a Inicio", exact: true })
      .click();
    const notice = page.getByRole("region", {
      name: "Pago sin terminar",
      exact: true,
    });
    await expect(notice).toContainText("Cadena grande");
    await expect(notice).toContainText("123.456");
    const before = await savedState(page);
    await notice
      .getByRole("button", { name: "Descartar borrador", exact: true })
      .click();
    await notice
      .getByRole("button", { name: "Conservar borrador", exact: true })
      .click();
    expect((await savedState(page)).draft).toEqual(before.draft);
    await notice
      .getByRole("button", { name: "Descartar borrador", exact: true })
      .click();
    await notice
      .getByRole("button", { name: "Sí, descartar", exact: true })
      .click();
    await expect(notice).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Registrar un pago", exact: true }),
    ).toBeFocused();
    const after = await savedState(page);
    expect(after.draft).toBeNull();
    expect(after.accounts).toEqual(before.accounts);
    expect(after.commitments).toEqual(before.commitments);
    expect(after.records).toEqual(before.records);
    await page.reload();
    await expect(
      page.getByRole("region", { name: "Pago sin terminar", exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: /Registrar pago de .* para Cadena pequeña/ })
      .click();
    await expect(
      page.getByRole("heading", { name: "Cadena pequeña", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Ya tienes otro pago en borrador", { exact: true }),
    ).toHaveCount(0);
  });
