import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { newDraft, DEMO_KEY } from "../src/lib/demo-finance";
import { associateCounterpart } from "../src/lib/demo-operations";
import { choose, savedState } from "./helpers/demo";

test("asociar contraparte modifica solo el compromiso esperado y protege concurrencia e historial", () => {
  const state = initialDemo();
  state.draft = { ...newDraft(state, "large"), amountCents: 12500000 };
  const counterpart = state.counterparts[0];
  const next = associateCounterpart(state, "large", counterpart.id, "");
  expect(next.commitments[0]).toEqual({
    ...state.commitments[0],
    counterpartId: counterpart.id,
  });
  expect(next.commitments[1]).toBe(state.commitments[1]);
  expect(next.draft).toBe(state.draft);
  expect(next.accounts).toBe(state.accounts);
  expect(next.records).toBe(state.records);
  expect(next.counterparts).toBe(state.counterparts);
  expect(next.reservations).toBe(state.reservations);
  expect(
    associateCounterpart(next, "large", counterpart.id, counterpart.id),
  ).toBe(next);
  expect(() => associateCounterpart(next, "large", "", "")).toThrow(
    /cambió en otra pestaña/,
  );
  expect(() => associateCounterpart(state, "large", "inexistente", "")).toThrow(
    /disponible/,
  );
  expect(
    associateCounterpart(next, "large", "", counterpart.id).commitments[0]
      .counterpartId,
  ).toBe("");
  const correcting = {
    ...state,
    draft: { ...state.draft, editingId: "pago-original" },
  };
  expect(() =>
    associateCounterpart(correcting, "large", counterpart.id, ""),
  ).toThrow(/corrección/);
});

for (const width of [390, 1440])
  test(`${width}: guardar o cancelar asociación vuelve al pago conservando sus datos`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pagos?compromiso=large&volver=inicio");
    await page.getByLabel("¿Cuánto pagaste?", { exact: true }).fill("125000");
    await page
      .getByLabel("Nota opcional", { exact: true })
      .fill("Pago ficticio para prueba");
    await choose(page, "¿De dónde salió?", /Efectivo/);
    const before = await savedState(page),
      counterpart = before.counterparts[0];
    await expect(
      page.getByRole("link", { name: /Gestionar contrapartes/ }),
    ).toHaveCount(0);
    await expect(
      page.getByText("No has asociado una contraparte.", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Asociar contraparte de Cadena grande",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", { name: "A quién pagas.", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Crear contraparte aquí", exact: true }),
    ).toHaveCount(0);
    await choose(page, "Contraparte y datos de pago", counterpart.name);
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    expect((await savedState(page)).commitments[0].counterpartId).toBe(
      before.commitments[0].counterpartId,
    );
    await expect(
      page.getByLabel("¿Cuánto pagaste?", { exact: true }),
    ).toHaveValue(/125\.000/);
    await expect(page.getByLabel("Nota opcional", { exact: true })).toHaveValue(
      "Pago ficticio para prueba",
    );
    await page
      .getByRole("button", {
        name: "Asociar contraparte de Cadena grande",
        exact: true,
      })
      .click();
    await choose(page, "Contraparte y datos de pago", counterpart.name);
    expect(
      (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
        .violations,
    ).toEqual([]);
    await page
      .getByRole("button", { name: "Guardar asociación", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Cambiar contraparte de Cadena grande",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "¿De dónde salió?", exact: true }),
    ).toContainText("Efectivo");
    await expect(
      page.getByLabel("¿Cuánto pagaste?", { exact: true }),
    ).toHaveValue(/125\.000/);
    const after = await savedState(page);
    expect(after.commitments[0].counterpartId).toBe(counterpart.id);
    expect(after.commitments[1]).toEqual(before.commitments[1]);
    expect(after.draft).toEqual(before.draft);
    expect(after.accounts).toEqual(before.accounts);
    expect(after.records).toEqual(before.records);
    expect(after.counterparts).toEqual(before.counterparts);
    await expect(
      page.getByText(
        "Copia estos datos para usarlos en tu banco o billetera.",
        { exact: true },
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Revisar pago", exact: true })
      .click();
    await expect(
      page.getByText(`A quién pagas: ${counterpart.name}.`, { exact: true }),
    ).toBeVisible();
  });

test("abrir, cancelar o guardar asociación no crea un borrador de pago sin cambios", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large&volver=inicio");
  await page
    .getByRole("button", {
      name: "Asociar contraparte de Cadena grande",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null")?.draft ?? null,
      DEMO_KEY,
    ),
  ).toBeNull();
  await page
    .getByRole("button", {
      name: "Asociar contraparte de Cadena grande",
      exact: true,
    })
    .click();
  await choose(
    page,
    "Contraparte y datos de pago",
    initialDemo().counterparts[0].name,
  );
  await page
    .getByRole("button", { name: "Guardar asociación", exact: true })
    .click();
  expect((await savedState(page)).draft).toBeNull();
  await page
    .getByRole("link", { name: "Volver a Inicio", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Pago sin terminar", exact: true }),
  ).toHaveCount(0);
});

test("en un reparto cada compromiso conserva su propia contraparte", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large&volver=inicio");
  await page
    .locator("summary")
    .filter({ hasText: "Repartir entre compromisos" })
    .click();
  await page
    .getByRole("checkbox", { name: "Incluir Cadena pequeña", exact: true })
    .check();
  await page
    .getByRole("button", {
      name: "Asociar contraparte de Cadena pequeña",
      exact: true,
    })
    .click();
  await choose(
    page,
    "Contraparte y datos de pago",
    initialDemo().counterparts[0].name,
  );
  await page
    .getByRole("button", { name: "Guardar asociación", exact: true })
    .click();
  const state = await savedState(page);
  expect(state.commitments[0].counterpartId).toBeFalsy();
  expect(state.commitments[1].counterpartId).toBe(state.counterparts[0].id);
  await expect(
    page.getByRole("region", {
      name: "Datos de pago · Cadena pequeña",
      exact: true,
    }),
  ).toContainText(state.counterparts[0].name);
  await expect(
    page.getByRole("region", {
      name: "Datos de pago · Cadena grande",
      exact: true,
    }),
  ).toContainText("No has asociado una contraparte.");
  expect(state.records).toEqual([]);
});
