import { initialDemo } from "./fixtures/initial-finance";
import { test, expect, devices } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { restoreDemo } from "../src/lib/demo-finance";
import { saveAccount } from "../src/lib/demo-operations";
import { choose, savedState } from "./helpers/demo";

test("crear y editar cuentas conserva saldo, identidad e historial; datos anteriores siguen siendo válidos", () => {
  const state = initialDemo();
  const edited = saveAccount(state, {
    id: "bank",
    name: "BBVA de prueba",
    kind: "wallet",
  });
  expect(edited.accounts[0]).toEqual({
    ...state.accounts[0],
    name: "BBVA de prueba",
    kind: "wallet",
  });
  expect(edited.records).toEqual(state.records);
  expect(edited.commitments).toEqual(state.commitments);
  expect(edited.reservations).toEqual(state.reservations);
  const created = saveAccount(edited, {
    id: "pocket",
    name: "Efectivo de bolsillo",
    kind: "cash",
  });
  expect(created.accounts.at(-1)).toMatchObject({
    kind: "cash",
    balanceCents: 0,
    reconciled: false,
  });
  expect(() =>
    saveAccount(created, {
      id: "duplicate",
      name: "bbva DE PRUEBA",
      kind: "bank",
    }),
  ).toThrow(/sin repetir/);
  expect(() =>
    saveAccount(created, {
      id: "invalid",
      name: "Cuenta inválida",
      kind: undefined,
    }),
  ).toThrow(/Elige/);
  const legacy = initialDemo();
  legacy.accounts.forEach((account) => delete account.kind);
  expect(restoreDemo(JSON.stringify(legacy)).accounts).toEqual(legacy.accounts);
});

for (const width of [390, 1440])
  test(`${width}: editar tipo y nombre de una cuenta sin alterar dinero`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/mi-dinero/cuentas");
    await page
      .getByRole("button", { name: "Editar Bancolombia", exact: true })
      .click();
    await page
      .getByLabel("Nombre de la cuenta", { exact: true })
      .fill("BBVA de prueba");
    const before = await savedState(page);
    await choose(page, "Tipo de cuenta", "Billetera digital");
    await page
      .getByRole("button", { name: "Guardar cuenta", exact: true })
      .click();
    await expect(
      page.getByText("Cuenta actualizada", { exact: true }),
    ).toBeVisible();
    const after = await savedState(page);
    expect(after.accounts[0]).toEqual({
      ...before.accounts[0],
      name: "BBVA de prueba",
      kind: "wallet",
    });
    expect(after.records).toEqual(before.records);
    await page
      .getByRole("button", { name: "Editar BBVA de prueba", exact: true })
      .click();
    await page
      .getByLabel("Nombre de la cuenta", { exact: true })
      .fill("No guardar");
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await page
      .getByRole("button", { name: "Editar BBVA de prueba", exact: true })
      .click();
    await expect(
      page.getByLabel("Nombre de la cuenta", { exact: true }),
    ).toHaveValue("BBVA de prueba");
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await page.goto("/mi-dinero");
    await expect(
      page.getByRole("heading", { name: "BBVA de prueba", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: "Transferir entre mis cuentas",
        exact: true,
      }),
    ).not.toBeVisible();
    await page.getByText("Más opciones", { exact: true }).click();
    await expect(
      page.getByRole("link", {
        name: "Transferir entre mis cuentas",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: "Apartar para un compromiso",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
        .violations,
    ).toEqual([]);
  });

test("móvil: desplegar no abre teclado ni desplaza la vista; navegar empieza arriba y campos legibles", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    baseURL,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  await page.goto("/contrapartes");
  const summary = page
    .locator("summary")
    .filter({ hasText: "Crear contraparte" });
  await summary.scrollIntoViewIfNeeded();
  const initial = await page.evaluate(() => window.scrollY);
  await summary.tap();
  const name = page.getByLabel("Nombre de la contraparte", { exact: true });
  await expect(name).toBeVisible();
  await expect(name).not.toBeFocused();
  expect(
    await name.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  expect(
    Math.abs((await page.evaluate(() => window.scrollY)) - initial),
  ).toBeLessThan(3);
  await page.getByRole("link", { name: "Mi dinero", exact: true }).tap();
  await expect(
    page.getByRole("heading", { name: "Tu dinero, claro.", exact: true }),
  ).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goto("/compromisos");
  const first = page.locator("section.bg-surface").first();
  const badge = first.locator("time");
  await expect(badge).toHaveAttribute("datetime", /\d{4}-\d{2}-\d{2}/);
  await expect(
    first.getByText("5 de diciembre de 2026", { exact: true }),
  ).toHaveCount(0);
  const dateBox = await badge.boundingBox(),
    titleBox = await first
      .getByRole("link", { name: "Cadena grande", exact: true })
      .boundingBox();
  expect(dateBox!.x).toBeLessThan(titleBox!.x);
  expect(dateBox!.y).toBeLessThanOrEqual(titleBox!.y + 1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});
