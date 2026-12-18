import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { savedState } from "./helpers/demo";

for (const width of [390, 1440]) {
  test(`${width}: contrapartes primero, creación plegable y edición con foco`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/contrapartes");
    const name = page.getByLabel("Nombre de la contraparte", { exact: true });
    await expect(name).not.toBeVisible();
    await expect(
      page.getByRole("region", { name: "Datos de pago", exact: true }),
    ).toBeVisible();
    await page
      .locator("summary")
      .filter({ hasText: "Crear contraparte" })
      .click();
    await expect(name).toBeFocused();
    await name.fill("Contraparte plegable · ficticia");
    await page
      .getByLabel("Cuenta, referencia o instrucciones de pago", { exact: true })
      .fill("REFERENCIA-FICTICIA");
    await page.reload();
    await expect(name).not.toBeVisible();
    await page
      .locator("summary")
      .filter({ hasText: "Crear contraparte" })
      .click();
    await expect(name).toHaveValue("Contraparte plegable · ficticia");
    await page
      .getByRole("button", { name: "Guardar contraparte", exact: true })
      .click();
    await expect(name).not.toBeVisible();
    await expect(
      page.locator("summary").filter({ hasText: "Crear contraparte" }),
    ).toBeFocused();
    await page
      .getByRole("button", {
        name: "Editar Contraparte plegable · ficticia",
        exact: true,
      })
      .click();
    await expect(name).toBeFocused();
    await expect(name).toHaveValue("Contraparte plegable · ficticia");
    await name.fill("Nombre sin guardar");
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(name).not.toBeVisible();
    expect((await savedState(page)).counterparts.at(-1)!.name).toBe(
      "Contraparte plegable · ficticia",
    );
    await page
      .getByRole("button", {
        name: "Editar Contraparte plegable · ficticia",
        exact: true,
      })
      .click();
    await name.fill("Contraparte editada · ficticia");
    await page
      .getByRole("button", { name: "Guardar contraparte", exact: true })
      .click();
    await expect(name).not.toBeVisible();
    expect((await savedState(page)).counterparts.at(-1)!.name).toBe(
      "Contraparte editada · ficticia",
    );
    expect((await savedState(page)).records).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
        .violations,
    ).toEqual([]);
  });
}

test("administración se recoge al guardar; creación directa permanece visible", async ({
  page,
}) => {
  for (const [route, title, label, value, save] of [
    [
      "/mi-dinero/cuentas",
      "Crear cuenta",
      "Nombre de la nueva cuenta",
      "Cuenta plegable ficticia",
      "Crear cuenta en $0",
    ],
    [
      "/mi-dinero/categorias",
      "Crear categoría",
      "Nueva categoría",
      "Categoría plegable ficticia",
      "Añadir categoría",
    ],
  ]) {
    await page.goto(route);
    const input = page.getByLabel(label, { exact: true });
    await expect(input).not.toBeVisible();
    const summary = page.locator("summary").filter({ hasText: title });
    await summary.click();
    await expect(input).toBeFocused();
    await input.fill(value);
    await page.getByRole("button", { name: save, exact: true }).click();
    await expect(input).not.toBeVisible();
    await expect(
      page.getByRole("listitem").filter({ hasText: value }),
    ).toBeVisible();
    await expect(summary).toBeFocused();
  }
  await page.goto("/compromisos/nuevo");
  await expect(
    page.getByLabel("Nombre del compromiso", { exact: true }),
  ).toBeVisible();
  await page.goto("/mi-dinero/movimiento?tipo=income");
  await expect(
    page.getByLabel("Importe del movimiento", { exact: true }),
  ).toBeVisible();
  await page.goto("/mi-dinero");
  await page.getByText("Más opciones", { exact: true }).click();
  await page.getByRole("link", { name: "Añadir cuenta", exact: true }).click();
  await expect(
    page.getByLabel("Nombre de la nueva cuenta", { exact: true }),
  ).toBeVisible();
});
