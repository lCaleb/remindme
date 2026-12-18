import { test, expect } from "@playwright/test";
import { emptyFinance } from "../src/lib/empty-finance";
import { DEMO_KEY } from "../src/lib/demo-finance";

test("desde cero: guía a crear datos propios sin ejemplos ni borrador automático", async ({ page }) => {
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: DEMO_KEY, state: emptyFinance() });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Añadir mi primera cuenta" })).toBeVisible();
  await expect(page.getByText("Bancolombia", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Cadena grande", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Añadir mi primera cuenta" }).click();
  await expect(page.getByRole("textbox", { name: "Nombre de la nueva cuenta" })).toHaveValue("");
  await page.goto("/mi-dinero");
  await expect(page.getByRole("link", { name: "Añadir mi primera cuenta" })).toBeVisible();
  await page.goto("/mi-dinero/movimiento?tipo=income");
  await expect(page.getByText("Primero añade una cuenta", { exact: true })).toBeVisible();
  await page.goto("/pagos");
  await expect(page.getByRole("link", { name: "Crear mi primer compromiso" })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).draft, DEMO_KEY)).toBeNull();
});
