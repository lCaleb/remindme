import { test, expect } from "@playwright/test";
import { choose, savedState } from "./helpers/demo";

test("banco: desglose conocido y abono extraordinario se registran desde la UI", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=card");
  await choose(
    page,
    "¿Cómo se distribuye este pago?",
    "Cuota con capital, intereses y cargos",
  );
  await page.getByLabel("Capital", { exact: true }).fill("220000");
  await page.getByLabel("Intereses", { exact: true }).fill("74000");
  await page
    .getByLabel("Seguros y otros cargos", { exact: true })
    .fill("10000");
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(
    page.getByRole("heading", { name: "Un pago menos, un respiro más." }),
  ).toBeVisible();
  expect((await savedState(page)).commitments[2].capitalCents).toBe(357823900);
  await page.goto("/pagos?compromiso=card");
  await page.getByLabel("¿Cuánto pagaste?").fill("50000");
  await choose(
    page,
    "¿Cómo se distribuye este pago?",
    "Abono extraordinario a capital",
  );
  await page
    .getByRole("checkbox", { name: /Confirmo que se aplicó a capital/ })
    .check();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(
    page.getByRole("heading", { name: "Un pago menos, un respiro más." }),
  ).toBeVisible();
  const state = await savedState(page);
  expect(state.commitments[2].capitalCents).toBe(352823900);
  expect(state.commitments[2].installments[0].remainingCents).toBe(0);
});

test("ingreso en efectivo conserva el origen al continuar con el pago", async ({
  page,
}) => {
  await page.goto("/mi-dinero/movimiento?tipo=income");
  await page.getByLabel("Importe del movimiento").fill("100000");
  await choose(page, "¿Dónde lo recibiste?", /Efectivo/);
  await page
    .getByRole("button", { name: "Revisar movimiento", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await page.getByRole("link", { name: /Registrar pagos y repartir/ }).click();
  await page.getByRole("button", { name: /Cadena pequeña/ }).click();
  await expect(
    page.getByRole("combobox", { name: "¿De dónde salió?" }),
  ).toContainText("Efectivo");
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(
    page.getByRole("heading", { name: "Un pago menos, un respiro más." }),
  ).toBeVisible();
  const state = await savedState(page);
  expect(state.accounts[0].balanceCents).toBe(170000000);
  expect(state.accounts[1].balanceCents).toBe(10000000);
});

test("un ajuste en otra pestaña obliga a revisar el saldo antes de confirmar", async ({
  page,
  context,
}) => {
  await page.goto("/pagos");
  await page.getByRole("button", { name: /Cadena grande/ }).click();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  const other = await context.newPage();
  await other.goto("/mi-dinero");
  await other
    .getByRole("region", { name: "Bancolombia", exact: true })
    .locator("summary")
    .click();
  await other.getByLabel("Saldo real de Bancolombia").fill("1900000");
  await other
    .getByRole("button", { name: "Guardar saldo real" })
    .first()
    .click();
  await expect(
    other
      .getByRole("region", { name: "Bancolombia", exact: true })
      .getByText("Saldo real actualizado", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar registro" }),
  ).toBeDisabled();
  expect((await savedState(page)).records).toHaveLength(1);
  await page.getByRole("button", { name: /Volver a los datos/ }).click();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(
    page.getByRole("heading", { name: "Un pago menos, un respiro más." }),
  ).toBeVisible();
  expect((await savedState(page)).accounts[0].balanceCents).toBe(140000000);
});
