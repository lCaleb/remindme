import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  defaultInstallmentPlan,
  generateInstallments,
  installmentPlanKey,
  hasInstallmentAdjustments,
  type InstallmentPlan,
} from "../src/lib/demo-installments";
import {
  restoreDemo,
  type Commitment,
} from "../src/lib/demo-finance";
import { saveCommitment } from "../src/lib/demo-operations";
import { formatMoney, parseMoney } from "../src/lib/money";
import { choose, savedState } from "./helpers/demo";

const plan = (patch: Partial<InstallmentPlan> = {}): InstallmentPlan => ({
  count: 24,
  customCount: false,
  frequency: "semimonthly",
  start: "2027-01-05",
  firstDay: 5,
  secondDay: 20,
  sameAmount: true,
  amountCents: 50000050,
  ...patch,
});

test("24 quincenas generan exactamente un año con centavos sin multiplicar pesos", () => {
  const rows = generateInstallments(plan());
  expect(rows).toHaveLength(24);
  expect(rows.slice(0, 3).map((row) => row.date)).toEqual([
    "2027-01-05",
    "2027-01-20",
    "2027-02-05",
  ]);
  expect(rows.at(-1)!.date).toBe("2027-12-20");
  expect(rows[0].remainingCents).toBe(50000050);
  expect(formatMoney(rows[0].remainingCents)).toMatch(/500\.000,50$/);
  expect(parseMoney("500000,50")).toEqual({ valid: true, cents: 50000050 });
  expect(
    formatMoney(rows.reduce((sum, row) => sum + row.remainingCents, 0)),
  ).toMatch(/12\.000\.012$/);
});

test("mensual conserva el día original, quincenal ajusta fin de mes y semanal es cada 7 días", () => {
  expect(
    generateInstallments(
      plan({ frequency: "monthly", start: "2028-01-31", count: 3 }),
    ).map((row) => row.date),
  ).toEqual(["2028-01-31", "2028-02-29", "2028-03-31"]);
  expect(
    generateInstallments(
      plan({ start: "2027-01-31", firstDay: 15, secondDay: 31, count: 4 }),
    ).map((row) => row.date),
  ).toEqual(["2027-01-31", "2027-02-15", "2027-02-28", "2027-03-15"]);
  expect(
    generateInstallments(
      plan({ frequency: "weekly", start: "2027-01-01", count: 3 }),
    ).map((row) => row.date),
  ).toEqual(["2027-01-01", "2027-01-08", "2027-01-15"]);
  expect(
    generateInstallments(
      plan({ frequency: "biweekly", start: "2027-01-01", count: 3 }),
    ).map((row) => row.date),
  ).toEqual(["2027-01-01", "2027-01-15", "2027-01-29"]);
  expect(
    defaultInstallmentPlan([{ date: "2027-01-31", remainingCents: 100 }]),
  ).toMatchObject({ firstDay: 15, secondDay: 31 });
});

test("límites y configuración sin aplicar no guardan cuotas parciales", () => {
  for (const patch of [
    { count: 0 },
    { count: 601 },
    { count: 2.5 },
    { start: "2027-02-30" },
    { firstDay: 16 },
    { secondDay: 15 },
    { amountCents: null },
    { amountCents: 0 },
  ])
    expect(() => generateInstallments(plan(patch))).toThrow();
  expect(() =>
    generateInstallments(
      plan({ frequency: "monthly", start: "9999-12-31", count: 2 }),
    ),
  ).toThrow(/rango/);
  const p = plan();
  const item: Commitment = {
    id: "planned",
    name: "Plan de ejemplo",
    kind: "debt",
    pinned: false,
    capitalCents: 0,
    pendingBreakdownCents: 0,
    installments: generateInstallments(p),
    schedule: {
      mode: "explicit",
      start: p.start,
      end: null,
      days: [],
      amountCents: 0,
      exceptions: [],
      plan: p,
    },
  };
  expect(() => saveCommitment(initialDemo(), item)).toThrow(
    /Prepara las cuotas/,
  );
  p.appliedKey = installmentPlanKey(p);
  const saved = saveCommitment(initialDemo(), item);
  expect(
    restoreDemo(JSON.stringify(saved)).commitments.at(-1)!.installments,
  ).toHaveLength(24);
  expect(saved.commitments.at(-1)!.capitalCents).toBe(1200001200);
  expect(saved.accounts).toEqual(initialDemo().accounts);
  // Los días de quincena no se usan en una frecuencia mensual.
  const monthly = plan({ frequency: "monthly", count: 3, firstDay: 1.5 });
  monthly.appliedKey = installmentPlanKey(monthly);
  const other = saveCommitment(initialDemo(), {
    ...item,
    installments: generateInstallments(monthly),
    schedule: { ...item.schedule!, plan: monthly },
  });
  expect(
    restoreDemo(JSON.stringify(other)).commitments.at(-1)!.installments,
  ).toHaveLength(3);
});

for (const width of [390, 1440])
  test(`${width}: 24 cuotas configuradas juntas con detalle cerrado`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    await page.goto("/compromisos/nuevo");
    await page
      .getByLabel("Nombre del compromiso", { exact: true })
      .fill("24 cuotas · ejemplo");
    await choose(
      page,
      "¿Cómo se repite?",
      "Cuotas programadas · número y frecuencia",
    );
    await choose(page, "Número de cuotas o vueltas", "24 cuotas");
    await choose(
      page,
      "Frecuencia de las cuotas",
      "Quincenal · dos veces al mes",
    );
    await page
      .getByLabel("Fecha inicial de las cuotas", { exact: true })
      .fill("2027-01-05");
    await page
      .getByLabel("Importe de cada cuota", { exact: true })
      .fill("500000,50");
    await page
      .getByRole("button", { name: "Generar 24 cuotas", exact: true })
      .click();
    const config = page
      .locator("details")
      .filter({
        has: page
          .locator("summary")
          .filter({ hasText: "1. Fechas y valor inicial" }),
      })
      .first();
    await expect(config).not.toHaveAttribute("open");
    await expect(
      page.getByLabel("Importe de cada cuota", { exact: true }),
    ).not.toBeVisible();
    await expect(page.locator('input[inputmode="decimal"]')).toHaveCount(1);
    await expect(
      page.locator("summary").filter({ hasText: "Ver detalle de 24 cuotas" }),
    ).toBeVisible();
    expect((await savedState(page)).commitments).toHaveLength(3);
    await page.reload();
    await expect(
      page.locator("summary").filter({ hasText: "Ver detalle de 24 cuotas" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Revisar compromiso", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Revisa tu compromiso." }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.getByRole("button", { name: "Confirmar compromiso" }).click();
    await expect(
      page.getByRole("heading", { name: "24 cuotas · ejemplo", exact: true }),
    ).toBeVisible();
    const state = await savedState(page),
      item = state.commitments.at(-1)!;
    expect(item.installments).toHaveLength(24);
    expect(item.installments[0].remainingCents).toBe(50000050);
    expect(item.installments.at(-1)!.date).toBe("2027-12-20");
    expect(item.capitalCents).toBe(1200001200);
  });

test("64 cuotas con importes por rango y editor individual sin 64 formularios", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("64 vueltas · ejemplo");
  await choose(
    page,
    "¿Cómo se repite?",
    "Cuotas programadas · número y frecuencia",
  );
  await choose(page, "Número de cuotas o vueltas", "64 cuotas");
  await choose(page, "Frecuencia de las cuotas", "Semanal");
  await choose(
    page,
    "¿Todas tienen el mismo importe?",
    "No, hay valores diferentes",
  );
  await page
    .getByLabel("Valor inicial para todas", { exact: true })
    .fill("500000,50");
  await page
    .getByRole("button", { name: "Definir valores diferentes", exact: true })
    .click();
  await expect(
    page.getByText("2. Valores de tus cuotas", { exact: true }),
  ).toBeVisible();
  await choose(page, "¿Qué valores quieres cambiar?", "Varias cuotas a la vez");
  await page.getByLabel("Desde la cuota", { exact: true }).fill("1");
  await page.getByLabel("Hasta la cuota", { exact: true }).fill("32");
  await page
    .getByLabel("Valor para estas cuotas", { exact: true })
    .fill("450000,50");
  await page
    .getByRole("button", { name: "Aplicar a estas cuotas", exact: true })
    .click();
  await choose(page, "¿Qué valores quieres cambiar?", "Una cuota");
  await choose(page, "Selecciona la cuota", /^Cuota 64 ·/);
  await page
    .getByLabel("Valor de la cuota 64", { exact: true })
    .fill("750000,50");
  const values = page.getByRole("region", {
    name: "Valores de las cuotas",
    exact: true,
  });
  await expect(values.getByText("Cuotas 1–32", { exact: true })).toBeVisible();
  await expect(values.getByText("Cuotas 33–63", { exact: true })).toBeVisible();
  await expect(values.getByText("Cuota 64", { exact: true })).toBeVisible();
  await expect(values).toContainText("450.000,50 c/u");
  await expect(values).toContainText("500.000,50 c/u");
  await expect(values).toContainText("750.000,50 c/u");
  await expect(page.locator('input[inputmode="decimal"]')).toHaveCount(2);
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByRole("heading", { name: "64 vueltas · ejemplo", exact: true }),
  ).toBeVisible();
  const item = (await savedState(page)).commitments.at(-1)!;
  expect(item.installments).toHaveLength(64);
  expect(
    item.installments
      .slice(0, 32)
      .every((row) => row.remainingCents === 45000050),
  ).toBe(true);
  expect(item.installments[32].remainingCents).toBe(50000050);
  expect(item.installments[63].remainingCents).toBe(75000050);
});

test("regenerar solo advierte si se perderán ajustes particulares", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Cuotas ajustadas de ejemplo");
  await choose(
    page,
    "¿Cómo se repite?",
    "Cuotas programadas · número y frecuencia",
  );
  await choose(
    page,
    "¿Todas tienen el mismo importe?",
    "No, hay valores diferentes",
  );
  await page
    .getByLabel("Valor inicial para todas", { exact: true })
    .fill("100000");
  await page
    .getByRole("button", { name: "Definir valores diferentes", exact: true })
    .click();
  await page.getByLabel("Valor de la cuota 1", { exact: true }).fill("150000");
  await page
    .locator("summary")
    .filter({ hasText: "1. Fechas y valor inicial" })
    .click();
  await choose(page, "Número de cuotas o vueltas", "32 cuotas");
  await page
    .getByRole("button", { name: "Definir valores diferentes", exact: true })
    .click();
  await expect(
    page.getByText("¿Empezar de nuevo las cuotas?", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Volver a la configuración", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Prepara las cuotas" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Definir valores diferentes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Sí, rehacerlas y continuar", exact: true })
    .click();
  await expect(
    page.getByLabel("Valor de la cuota 1", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Valor de la cuota 1", { exact: true }),
  ).toHaveValue(/100\.000/);
  const state = await savedState(page);
  expect(state.commitments).toHaveLength(3);
  expect(state.records).toEqual([]);
  const form = state.forms["commitment-new"] as Commitment;
  expect(form.installments).toHaveLength(32);
});

test("cambiar cantidad no es un ajuste; cambiar un valor o fecha sí lo es", () => {
  const original = plan({ count: 24 });
  const rows = generateInstallments(original);
  original.appliedKey = installmentPlanKey(original);
  expect(
    hasInstallmentAdjustments(rows, {
      ...original,
      count: 2,
      sameAmount: false,
    }),
  ).toBe(false);
  expect(
    hasInstallmentAdjustments(
      rows.map((row, i) =>
        i === 1 ? { ...row, remainingCents: 9500000 } : row,
      ),
      original,
    ),
  ).toBe(true);
  expect(
    hasInstallmentAdjustments(
      rows.map((row, i) => (i === 1 ? { ...row, date: "2027-01-21" } : row)),
      original,
    ),
  ).toBe(true);
});

for (const width of [390, 1440])
  test(`${width}: elegir valores diferentes muestra dónde escribirlos sin aviso innecesario`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/compromisos/nuevo");
    await page
      .getByLabel("Nombre del compromiso", { exact: true })
      .fill("Dos valores de ejemplo");
    await choose(
      page,
      "¿Cómo se repite?",
      "Cuotas programadas · número y frecuencia",
    );
    await page
      .getByLabel("Importe de cada cuota", { exact: true })
      .fill("95000");
    await page
      .getByRole("button", { name: "Generar 12 cuotas", exact: true })
      .click();
    await page
      .locator("summary")
      .filter({ hasText: "1. Fechas y valor inicial" })
      .click();
    await choose(page, "Número de cuotas o vueltas", "Otro número de cuotas");
    await page.getByLabel("Cantidad de cuotas", { exact: true }).fill("2");
    await choose(
      page,
      "¿Todas tienen el mismo importe?",
      "No, hay valores diferentes",
    );
    await page
      .getByRole("button", { name: "Definir valores diferentes", exact: true })
      .click();
    await expect(
      page.getByText("¿Empezar de nuevo las cuotas?", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Valor de la cuota 1", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("2. Valores de tus cuotas", { exact: true }),
    ).toBeFocused();
    await choose(page, "Selecciona la cuota", /^Cuota 2 ·/);
    await page
      .getByLabel("Valor de la cuota 2", { exact: true })
      .fill("150000");
    await page
      .getByRole("button", { name: "Listo con los valores", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Revisar compromiso", exact: true })
      .click();
    await page.getByRole("button", { name: "Confirmar compromiso" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Dos valores de ejemplo",
        exact: true,
      }),
    ).toBeVisible();
    const state = await savedState(page);
    expect(
      state.commitments.at(-1)!.installments.map((row) => row.remainingCents),
    ).toEqual([9500000, 15000000]);
    expect(state.records).toEqual([]);
    expect(state.accounts[0].balanceCents).toBe(170000000);
  });
