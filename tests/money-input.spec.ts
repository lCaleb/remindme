import { test, expect, type Page } from "@playwright/test";
import { formatMoney, formatMoneyInput } from "../src/lib/money";
import { choose, savedState } from "./helpers/demo";

test("COP de edición: texto visible, centavos exactos y estados intermedios", () => {
  expect(formatMoneyInput("1900000,50")).toMatchObject({
    text: expect.stringMatching(/\$\s*1\.900\.000,50/),
    cents: 190000050,
    valid: true,
  });
  expect(formatMoneyInput("85,")).toMatchObject({
    text: expect.stringMatching(/85,$/),
    cents: 8500,
    valid: true,
  });
  expect(formatMoneyInput("0,00")).toMatchObject({
    text: expect.stringMatching(/0,00$/),
    cents: 0,
    valid: true,
  });
  expect(formatMoneyInput("")).toMatchObject({
    text: "",
    cents: null,
    valid: true,
  });
  expect(formatMoneyInput(",50")).toMatchObject({
    text: expect.stringMatching(/0,50$/),
    cents: 50,
    valid: true,
  });
  expect(formatMoneyInput(formatMoney(Number.MAX_SAFE_INTEGER)).cents).toBe(
    Number.MAX_SAFE_INTEGER,
  );
  for (const value of [
    "-500",
    "hola500",
    "1,000.50",
    "1.23",
    "500,123",
    "9007199254740992",
  ])
    expect(formatMoneyInput(value)).toMatchObject({
      text: value,
      valid: false,
      cents: null,
    });
  expect(
    formatMoneyInput("$ 1.23", 6, 6, {
      previousText: "$ 1.234",
      inputType: "insertFromPaste",
      data: "$ 1.23",
    }).valid,
  ).toBe(false);
});

test("importe de cuota se formatea mientras escribes y el borrador recibe un número", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  const field = page.getByLabel("Importe de cuota 1", { exact: true });
  await field.fill("");
  await field.pressSequentially("85000,");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(/\$\s*85\.000,$/);
  await field.pressSequentially("50");
  await expect(field).toHaveValue(/\$\s*85\.000,50$/);
  const state = await savedState(page);
  const form = state.forms["commitment-new"] as {
    installments: { remainingCents: number }[];
  };
  expect(form.installments[0].remainingCents).toBe(8500050);
  expect(typeof form.installments[0].remainingCents).toBe("number");
  expect(state.records).toEqual([]);
});

test("editar en medio y borrar junto a separadores conserva el cursor", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  const field = page.getByLabel("Importe de cuota 1", { exact: true });
  await field.fill("12345");
  await field.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(el.value.indexOf("3"), el.value.indexOf("3")),
  );
  await field.pressSequentially("9");
  await expect(field).toHaveValue(/129\.345$/);
  expect(
    await field.evaluate(
      (el: HTMLInputElement) => el.selectionStart === el.value.indexOf("9") + 1,
    ),
  ).toBe(true);
  await field.fill("12345");
  await field.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(el.value.indexOf(".") + 1, el.value.indexOf(".") + 1),
  );
  await field.press("Backspace");
  await expect(field).toHaveValue(/1\.345$/);
  await field.fill("12345");
  await field.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(el.value.indexOf("."), el.value.indexOf(".")),
  );
  await field.press("Delete");
  await expect(field).toHaveValue(/1\.245$/);
  await field.fill("1234,50");
  await field.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(el.value.indexOf(",") + 1, el.value.indexOf(",") + 2),
  );
  await field.pressSequentially("7");
  await expect(field).toHaveValue(/1\.234,70$/);
});

test("vacío restaura sugerido, cero es explícito y texto inválido no habilita el pago", async ({
  page,
}) => {
  await page.goto("/pagos");
  await page.getByRole("button", { name: /Cadena grande/ }).click();
  const field = page.getByLabel("¿Cuánto pagaste?");
  await field.fill("");
  await page.keyboard.press("Tab");
  await expect(field).toHaveValue(/500\.000/);
  await field.fill("0");
  await expect(field).toHaveValue(/\$\s*0$/);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Revisar pago", exact: true }),
  ).toBeDisabled();
  await field.fill("1,000.50");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  expect((await savedState(page)).draft?.amountCents).toBeNull();
  expect(
    await field.evaluate((el: HTMLInputElement) => el.validity.valid),
  ).toBe(false);
});

async function checkMoneyFields(page: Page, count: number) {
  const fields = page.locator('input[inputmode="decimal"]');
  await expect(fields).toHaveCount(count);
  for (const field of await fields.all()) {
    await field.fill("1234567,50");
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(/\$\s*1\.234\.567,50$/);
  }
}

test("mismo formato en ahorro, meta, recurrencia y excepciones", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await choose(page, "¿Qué debe hacer cada pago?", "Acumular dinero");
  await checkMoneyFields(page, 3);
  await choose(page, "¿Cómo se repite?", "Varios días de cada mes");
  await checkMoneyFields(page, 3);
  await page.getByRole("button", { name: "Añadir excepción" }).click();
  await page
    .getByRole("checkbox", { name: "Omitir este aporte", exact: true })
    .uncheck();
  await checkMoneyFields(page, 4);
});

test("mismo formato en capital, intereses, cargos, movimiento, reservas y saldo real", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=card");
  await choose(
    page,
    "¿Cómo se distribuye este pago?",
    "Cuota con capital, intereses y cargos",
  );
  await checkMoneyFields(page, 4);
  await page.goto("/mi-dinero/movimiento");
  await checkMoneyFields(page, 1);
  await page.goto("/reservas");
  await checkMoneyFields(page, 3);
  await page.goto("/mi-dinero");
  await page
    .locator("summary")
    .filter({ hasText: "Actualizar saldo real" })
    .first()
    .click();
  await page.getByLabel("Saldo real de Bancolombia").fill("1234567,50");
  await expect(page.getByLabel("Saldo real de Bancolombia")).toHaveValue(
    /\$\s*1\.234\.567,50$/,
  );
  await page
    .getByRole("button", { name: "Guardar saldo real" })
    .first()
    .click();
  const state = await savedState(page);
  expect(state.accounts[0].balanceCents).toBe(123456750);
  expect(typeof state.accounts[0].balanceCents).toBe("number");
});
