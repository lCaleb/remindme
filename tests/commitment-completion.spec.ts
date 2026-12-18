import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { choose, savedState } from "./helpers/demo";
import {
  restoreDemo,
  newDraft,
  confirmPayment,
  type Commitment,
} from "../src/lib/demo-finance";
import { saveCommitment } from "../src/lib/demo-operations";
import {
  generateInstallments,
  installmentPlanKey,
  hasInstallmentAdjustments,
  type InstallmentPlan,
} from "../src/lib/demo-installments";

for (const width of [390, 1440]) {
  test(`${width}: compromiso con desglose variable y contraparte sin salir del formulario`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/compromisos/nuevo");
    await page
      .getByLabel("Nombre del compromiso", { exact: true })
      .fill("Crédito con Andrea · prueba");
    await choose(page, "¿Qué debe hacer cada pago?", "Reducir una deuda");
    await page.getByRole("checkbox", { name: "Tiene intereses y cargos", exact: true }).check();
    await page.getByLabel("Capital pendiente", { exact: true }).fill("700000");
    await choose(
      page,
      "¿Cómo se repite?",
      "Cuotas programadas · número y frecuencia",
    );
    await choose(page, "Número de cuotas o vueltas", "6 cuotas");
    await page
      .getByLabel("Importe de cada cuota", { exact: true })
      .fill("100000");
    await page
      .getByRole("button", { name: "Generar 6 cuotas", exact: true })
      .click();
    await choose(
      page,
      "¿Conoces el desglose de estas cuotas?",
      "Sí, quiero indicar los valores",
    );
    await page
      .getByLabel("Capital previsto por cuota", { exact: true })
      .fill("80000");
    await page
      .getByLabel("Intereses previstos por cuota", { exact: true })
      .fill("15000");
    await page
      .getByLabel("Seguros y cargos previstos por cuota", { exact: true })
      .fill("5000");
    await choose(
      page,
      "¿Qué cuotas quieres desglosar?",
      "Una cuota o un rango",
    );
    await page
      .getByLabel("Desglosar hasta la cuota", { exact: true })
      .fill("1");
    await page
      .getByLabel("Capital previsto por cuota", { exact: true })
      .fill("85000");
    await page
      .getByLabel("Intereses previstos por cuota", { exact: true })
      .fill("10000");
    await page
      .getByRole("button", { name: "Crear contraparte aquí", exact: true })
      .click();
    await page
      .getByLabel("Nombre de la contraparte", { exact: true })
      .fill("Andrea ficticia");
    await page
      .getByLabel("Banco o medio de pago", { exact: true })
      .fill("Banco de prueba");
    await page
      .getByLabel("Cuenta, referencia o instrucciones de pago", { exact: true })
      .fill("REFERENCIA-FICTICIA-123");
    await page.reload();
    await expect(
      page.getByLabel("Nombre de la contraparte", { exact: true }),
    ).toHaveValue("Andrea ficticia");
    expect((await savedState(page)).commitments).toHaveLength(3);
    await page
      .getByRole("button", { name: "Guardar y usar contraparte", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: "Editar datos de la contraparte",
        exact: true,
      })
      .click();
    await page
      .getByLabel("Notas de la contraparte", { exact: true })
      .fill("Solo demostración");
    await page
      .getByRole("button", { name: "Guardar y usar contraparte", exact: true })
      .click();
    const before = await savedState(page);
    await page
      .getByRole("button", { name: "Revisar compromiso", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Revisa tu compromiso." }),
    ).toBeVisible();
    await expect(
      page.getByText("Andrea ficticia", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Valores de las cuotas", exact: true }),
    ).toContainText("intereses");
    expect((await savedState(page)).commitments).toHaveLength(3);
    await page
      .getByRole("button", { name: "Volver a los datos", exact: true })
      .click();
    const finalButton = page.getByRole("button", {
      name: "Revisar compromiso",
      exact: true,
    });
    expect(
      await finalButton.evaluate(
        (el) => el.closest("form")?.lastElementChild === el.parentElement,
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
        .violations,
    ).toEqual([]);
    await finalButton.click();
    await page
      .getByRole("button", { name: "Confirmar compromiso", exact: true })
      .click();
    const after = await savedState(page),
      item = after.commitments.at(-1)!;
    expect(item.installments[0].plannedBreakdown).toEqual({
      capitalCents: 8500000,
      interestCents: 1000000,
      chargesCents: 500000,
    });
    expect(item.installments[1].plannedBreakdown?.interestCents).toBe(1500000);
    expect(item.counterpartId).toBe(after.counterparts.at(-1)!.id);
    expect(after.accounts).toEqual(before.accounts);
    expect(after.records).toEqual(before.records);
    await page.goto(`/pagos?compromiso=${item.id}`);
    await expect(
      page.getByText("Desglose previsto de la próxima cuota", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("combobox", {
        name: "¿Cómo se distribuye este pago?",
        exact: true,
      }),
    ).toContainText("Calcular automáticamente (estimado)");
    await page
      .getByRole("button", { name: "Usar desglose previsto", exact: true })
      .click();
    await expect(page.getByLabel("Intereses", { exact: true })).toHaveValue(
      /10\.000/,
    );
  });
}

test("rechaza desgloses incompletos e incoherentes, conserva los anteriores y protege cuotas pagadas", () => {
  const state = initialDemo();
  const plan: InstallmentPlan = {
    count: 6,
    customCount: false,
    frequency: "monthly",
    start: "2026-12-06",
    firstDay: 6,
    secondDay: 21,
    sameAmount: true,
    amountCents: 10000000,
  };
  const item: Commitment = {
    id: "planned-test",
    name: "Ficticio con interés",
    kind: "debt",
    interestBearing: true,
    pinned: false,
    capitalCents: 60000000,
    pendingBreakdownCents: 0,
    installments: generateInstallments(plan),
    schedule: {
      mode: "explicit",
      plan: { ...plan, appliedKey: installmentPlanKey(plan) },
      start: plan.start,
      end: null,
      days: [],
      amountCents: 0,
      exceptions: [],
    },
  };
  item.installments[0].plannedBreakdown = {
    capitalCents: 8000000,
    interestCents: null,
    chargesCents: 0,
  };
  expect(() => saveCommitment(state, item)).toThrow(/Completa capital/);
  item.installments[0].plannedBreakdown.interestCents = 1000000;
  expect(() => saveCommitment(state, item)).toThrow(/sumar/);
  item.installments[0].plannedBreakdown.interestCents = 2000000;
  const saved = saveCommitment(state, item);
  expect(
    hasInstallmentAdjustments(item.installments, item.schedule!.plan!),
  ).toBe(true);
  expect(
    restoreDemo(JSON.stringify(saved)).commitments.at(-1)!.installments,
  ).toEqual(item.installments);
  const old = initialDemo();
  expect(restoreDemo(JSON.stringify(old)).commitments).toEqual(old.commitments);
  const draft = {
    ...newDraft(saved, item.id),
    source: "none",
    amountCents: 10000000,
    bankMode: "known" as const,
    capitalCents: 8000000,
    interestCents: 2000000,
    chargesCents: 0,
  };
  const paid = confirmPayment({ ...saved, draft }, false);
  expect(paid.commitments.at(-1)!.capitalCents).toBe(52000000);
  const edited = structuredClone(paid.commitments.at(-1)!);
  edited.installments[0].plannedBreakdown!.interestCents = 1000000;
  edited.installments[0].plannedBreakdown!.capitalCents = 9000000;
  expect(() => saveCommitment(paid, edited)).toThrow(/ya tiene pagos/);
});

test("recurrencia aplica desglose habitual sin inventarlo en excepciones de otro importe", () => {
  const state = initialDemo();
  const item: Commitment = {
    id: "recurring-interest",
    name: "Recurrente ficticio",
    kind: "bank",
    pinned: false,
    capitalCents: 100000000,
    pendingBreakdownCents: 0,
    installments: [],
    schedule: {
      mode: "recurring",
      start: "2026-12-06",
      end: "2027-02-28",
      days: [6],
      amountCents: 10000000,
      plannedBreakdown: {
        capitalCents: 8000000,
        interestCents: 1500000,
        chargesCents: 500000,
      },
      exceptions: [
        {
          date: "2027-01-06",
          skip: false,
          movedTo: null,
          amountCents: 9000000,
        },
      ],
    },
  };
  const saved = saveCommitment(state, item),
    rows = saved.commitments.at(-1)!.installments;
  expect(
    rows.find((row) => row.date === "2026-12-06")?.plannedBreakdown
      ?.interestCents,
  ).toBe(1500000);
  expect(
    rows.find((row) => row.date === "2027-01-06")?.plannedBreakdown,
  ).toBeUndefined();
});
