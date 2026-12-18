import { test, expect, devices } from "@playwright/test";
test.use({ ...devices["iPhone 13"] });

test("el enlace antiguo abre la app y la barra navega mediante toques", async ({ page }) => {
  await page.goto("/sistema-visual");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Un paso a la vez." })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Navegación principal" });
  await navigation.getByRole("link", { name: "Compromisos", exact: true }).tap();
  await expect(page).toHaveURL("/compromisos");
  await expect(page.getByRole("link", { name: "Crear compromiso", exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Mi dinero", exact: true }).tap();
  await expect(page).toHaveURL("/mi-dinero");
  await expect(page.getByRole("link", { name: "Recibí dinero", exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "Inicio", exact: true }).tap();
  await expect(page).toHaveURL("/");
});

test("el catálogo conserva una salida explícita hacia la aplicación", async ({ page }) => {
  await page.goto("/componentes");
  await page.getByRole("link", { name: "Abrir la aplicación →" }).click();
  await expect(page).toHaveURL("/");
});
