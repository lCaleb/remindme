import { initialDemo } from "./fixtures/initial-finance";
import { test, expect, type Page } from "@playwright/test";
import { newDraft, DEMO_KEY } from "../src/lib/demo-finance";
import { persistPaymentDraft } from "../src/lib/demo-operations";
import { savedState } from "./helpers/demo";

async function storedDraft(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "null")?.draft ?? null,
    DEMO_KEY,
  );
}

for (const width of [390, 1440])
  test(`${width}: abrir, enfocar y volver sin cambios no crea borrador`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pagos?compromiso=large&volver=inicio");
    const amount = page.getByLabel("¿Cuánto pagaste?", { exact: true });
    await expect(amount).toHaveValue(/500\.000/);
    await amount.focus();
    await amount.blur();
    expect(await storedDraft(page)).toBeNull();
    await amount.fill("500000");
    await amount.blur();
    expect(await storedDraft(page)).toBeNull();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Cadena grande", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Tu pago sigue aquí.", exact: true }),
    ).toHaveCount(0);
    expect(await storedDraft(page)).toBeNull();
    await page
      .getByRole("link", { name: "Volver a Inicio", exact: true })
      .click();
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("region", { name: "Pago sin terminar", exact: true }),
    ).toHaveCount(0);
    expect(await storedDraft(page)).toBeNull();
  });

test("la selección general permite mirar varias deudas sin guardar ni pedir descartar", async ({
  page,
}) => {
  await page.goto("/pagos");
  await page.getByRole("button", { name: /Cadena grande/ }).click();
  await page.getByLabel("¿Cuánto pagaste?", { exact: true }).waitFor();
  expect(await storedDraft(page)).toBeNull();
  await page
    .getByRole("button", { name: "Volver a elegir compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: /Cadena pequeña/ }).click();
  await expect(
    page.getByRole("heading", { name: "Cadena pequeña", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Descartar borrador y cambiar",
      exact: true,
    }),
  ).toHaveCount(0);
  expect(await storedDraft(page)).toBeNull();
  await page
    .getByRole("link", { name: "Salir a Inicio →", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Pago sin terminar", exact: true }),
  ).toHaveCount(0);
});

test("revisar el importe sugerido sí guarda un borrador sin registrar el pago", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large&volver=inicio");
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Así quedaría.", exact: true }),
  ).toBeVisible();
  const state = await savedState(page);
  expect(state.draft?.amountCents).toBe(50000000);
  expect(state.records).toEqual([]);
  expect(state.accounts).toEqual(initialDemo().accounts);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Tu pago sigue aquí.", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Revisar borrador", exact: true })
    .click();
  await expect(
    page.getByLabel("¿Cuánto pagaste?", { exact: true }),
  ).toHaveValue(/500\.000/);
});

test("persistir datos nuevos nunca sustituye un borrador creado en otra pestaña", () => {
  const state = initialDemo(),
    draft = newDraft(state, "large");
  const saved = persistPaymentDraft(
    state,
    { ...draft, amountCents: 12300000 },
    null,
  );
  expect(saved.draft?.amountCents).toBe(12300000);
  const concurrent = { ...state, draft: newDraft(state, "small") };
  expect(() => persistPaymentDraft(concurrent, draft, null)).toThrow(
    /borrador cambió/,
  );
  expect(() => persistPaymentDraft(concurrent, draft, saved.draft)).toThrow(
    /borrador cambió/,
  );
  expect(concurrent.draft.commitmentId).toBe("small");
});
