import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { savedState } from "./helpers/demo";
import { paymentReturn } from "../src/lib/payment-navigation";

test("el regreso usa destinos internos explícitos", () => {
  expect(paymentReturn("inicio", "large").href).toBe("/");
  expect(paymentReturn("detalle", "large").href).toBe("/compromisos/large");
  expect(paymentReturn("detalle", "large", "small").href).toBe(
    "/compromisos/small",
  );
  expect(paymentReturn("dinero").href).toBe("/mi-dinero");
  expect(paymentReturn("reservas").href).toBe("/reservas");
  expect(paymentReturn("https://example.com", "large").href).toBe(
    "/compromisos",
  );
});

for (const width of [390, 1440])
  test(`${width}: toda la fila abre solo el pago elegido y permite volver arriba`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const row = page.getByRole("button", {
      name: /Registrar pago de .* para Cadena grande/,
    });
    await expect(row.locator("button,a")).toHaveCount(0);
    await row.getByText("Cadena grande", { exact: true }).click();
    await expect(
      page.getByLabel("¿Cuánto pagaste?", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Cadena grande", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "¿Qué pagaste?", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Tarjeta bancaria/ }),
    ).toHaveCount(0);
    const back = page.getByRole("link", {
      name: "Volver a Inicio",
      exact: true,
    });
    expect((await back.boundingBox())!.y).toBeLessThan(
      (await page
        .getByRole("heading", { name: "Cadena grande", exact: true })
        .boundingBox())!.y,
    );
    await page.getByLabel("¿Cuánto pagaste?", { exact: true }).fill("125000");
    await page
      .getByRole("button", { name: "Revisar pago", exact: true })
      .click();
    const editBack = page.getByRole("button", {
      name: "Volver a los datos",
      exact: true,
    });
    expect((await editBack.boundingBox())!.y).toBeLessThan(
      (await page
        .getByRole("heading", { name: "Así quedaría.", exact: true })
        .boundingBox())!.y,
    );
    await editBack.click();
    await expect(
      page.getByLabel("¿Cuánto pagaste?", { exact: true }),
    ).toHaveValue(/125\.000/);
    await back.click();
    await expect(page).toHaveURL("/");
    expect((await savedState(page)).draft?.amountCents).toBe(12500000);
    expect((await savedState(page)).records).toHaveLength(0);
  });

test("elegir de nuevo conserva el borrador y cambiar deuda requiere confirmación", async ({
  page,
}) => {
  await page.goto("/pagos");
  await page.getByRole("button", { name: /Cadena grande/ }).click();
  await page.getByLabel("¿Cuánto pagaste?", { exact: true }).fill("123456");
  await page
    .getByRole("button", { name: "Volver a elegir compromiso", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "¿Qué pagaste?", exact: true }),
  ).toBeVisible();
  const original = await savedState(page);
  await page.getByRole("button", { name: /Cadena pequeña/ }).click();
  await expect(
    page.getByText("¿Cambiar a Cadena pequeña?", { exact: true }),
  ).toBeVisible();
  expect((await savedState(page)).draft).toEqual(original.draft);
  await page
    .getByRole("button", { name: "Conservar mi borrador", exact: true })
    .click();
  await page.getByRole("button", { name: /Cadena grande/ }).click();
  await expect(
    page.getByLabel("¿Cuánto pagaste?", { exact: true }),
  ).toHaveValue(/123\.456/);
  await page
    .getByRole("button", { name: "Volver a elegir compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: /Cadena pequeña/ }).click();
  await page
    .getByRole("button", { name: "Descartar borrador y cambiar", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Cadena pequeña", exact: true }),
  ).toBeVisible();
  const after = await savedState(page);
  expect(after.draft).toBeNull();
  await expect(
    page.getByLabel("¿Cuánto pagaste?", { exact: true }),
  ).toHaveValue(/200\.000/);
  expect(after.accounts).toEqual(original.accounts);
  expect(after.records).toEqual(original.records);
});

test("un acceso directo no reemplaza otro borrador; el regreso sigue disponible tras recargar", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large&volver=inicio");
  await page.getByLabel("¿Cuánto pagaste?", { exact: true }).fill("135000");
  const original = await savedState(page);
  await page.goto("/pagos?compromiso=card&volver=detalle");
  await expect(
    page.getByText("Ya tienes otro pago en borrador", { exact: true }),
  ).toBeVisible();
  expect((await savedState(page)).draft).toEqual(original.draft);
  await expect(
    page.getByRole("link", { name: "Volver al compromiso", exact: true }),
  ).toHaveAttribute("href", "/compromisos/card");
  await page.reload();
  await page
    .getByRole("button", { name: "Revisar borrador", exact: true })
    .click();
  await expect(
    page.getByLabel("¿Cuánto pagaste?", { exact: true }),
  ).toHaveValue(/135\.000/);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await page
    .getByRole("link", { name: "Volver al compromiso", exact: true })
    .click();
  await expect(page).toHaveURL("/compromisos/card");
  await page.getByRole("link", { name: "Registrar pago", exact: true }).click();
  await page
    .getByRole("button", { name: "Abrir Tarjeta bancaria", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Descartar borrador y cambiar", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Tarjeta bancaria", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver al compromiso", exact: true }),
  ).toHaveAttribute("href", "/compromisos/card");
});

test("corregir un pago repartido vuelve al compromiso desde cuyo historial se abrió", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large&volver=inicio");
  await page.getByLabel("¿Cuánto pagaste?", { exact: true }).waitFor();
  await page
    .locator("summary")
    .filter({ hasText: "Repartir entre compromisos" })
    .click();
  await page
    .getByRole("checkbox", { name: "Incluir Cadena pequeña", exact: true })
    .check();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirmar registro", exact: true })
    .click();
  await page
    .getByRole("heading", {
      name: "Un pago menos, un respiro más.",
      exact: true,
    })
    .waitFor();
  const before = await savedState(page);
  await page.goto("/compromisos/small");
  await page
    .getByRole("button", { name: "Corregir este pago", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Revisar borrador", exact: true })
    .click();
  const back = page.getByRole("link", {
    name: "Volver al compromiso",
    exact: true,
  });
  await expect(back).toHaveAttribute("href", "/compromisos/small");
  await back.click();
  await expect(page).toHaveURL("/compromisos/small");
  const after = await savedState(page);
  expect(after.records).toEqual(before.records);
  expect(after.accounts).toEqual(before.accounts);
});
