import { initialDemo } from "./fixtures/initial-finance";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  DEMO_KEY,
  adjustBalance,
  confirmPayment,
  newDraft,
  paymentError,
  restoreDemo,
} from "../src/lib/demo-finance";

test("cadena: abono parcial, anticipos y reintento sin duplicar", () => {
  const state = initialDemo();
  state.draft = { ...newDraft(state, "large"), amountCents: 75000000 };
  const next = confirmPayment(state, false);
  expect(next.accounts[0].balanceCents).toBe(95000000);
  expect(
    next.commitments[0].installments
      .slice(0, 3)
      .map((row) => row.remainingCents),
  ).toEqual([0, 25000000, 50000000]);
  expect(confirmPayment(next, false)).toEqual(next);
  expect(next.records).toHaveLength(1);
  expect(state.accounts[0].balanceCents).toBe(170000000);
  state.draft = { ...newDraft(state, "large"), amountCents: 25000000 };
  expect(
    confirmPayment(state, false).commitments[0].installments[0].remainingCents,
  ).toBe(25000000);
});

test("saldo insuficiente: decisión explícita y diferencia que no afecta ajustes futuros", () => {
  const state = initialDemo();
  state.draft = {
    ...newDraft(state, "large"),
    amountCents: 50000000,
    source: "cash",
  };
  expect(() => confirmPayment(state, false)).toThrow(/Actualiza/);
  const next = confirmPayment(state, true);
  expect(next.accounts[1].balanceCents).toBe(0);
  expect(next.records[0].amountCents).toBe(50000000);
  expect(next.records[0].shortageCents).toBe(30000000);
  const adjusted = adjustBalance(next, "cash", 190000000);
  expect(adjusted.accounts[1].balanceCents).toBe(190000000);
  expect(adjusted.records[1].kind).toBe("adjustment");
});

test("sin cuenta: cubre la cuota sin cambiar saldos", () => {
  const state = initialDemo();
  state.draft = { ...newDraft(state, "small"), source: "none" };
  const next = confirmPayment(state, false);
  expect(next.accounts).toEqual(state.accounts);
  expect(next.commitments[1].installments[0].remainingCents).toBe(0);
});

test("banco: desglose pendiente, capital conocido y abono extraordinario", () => {
  const state = initialDemo();
  state.draft = { ...newDraft(state, "card"), bankMode: "pending" };
  const pending = confirmPayment(state, false);
  expect(pending.commitments[2].capitalCents).toBe(379823900);
  expect(pending.commitments[2].pendingBreakdownCents).toBe(30400000);
  state.draft = {
    ...state.draft,
    bankMode: "known",
    capitalCents: 22000000,
    interestCents: 7400000,
    chargesCents: 1000000,
  };
  expect(confirmPayment(state, false).commitments[2].capitalCents).toBe(
    357823900,
  );
  state.draft = {
    ...state.draft,
    bankMode: "capital",
    capitalConfirmed: false,
  };
  expect(paymentError(state, state.draft)).toMatch(/Confirma/);
  state.draft.capitalConfirmed = true;
  const capital = confirmPayment(state, false);
  expect(capital.commitments[2].installments).toEqual(
    state.commitments[2].installments,
  );
  expect(capital.commitments[2].capitalCents).toBe(349423900);
});

test("límites, desglose erróneo y borrador incompleto recuperable", () => {
  const state = initialDemo();
  state.draft = { ...newDraft(state, "large"), amountCents: 500000001 };
  expect(paymentError(state, state.draft)).toMatch(/supera/);
  state.draft = {
    ...newDraft(state, "card"),
    bankMode: "known",
    capitalCents: 1,
  };
  expect(paymentError(state, state.draft)).toMatch(/sumar/);
  state.draft = { ...state.draft, date: "", amountCents: null };
  expect(restoreDemo(JSON.stringify(state))).toEqual(state);
  expect(() => restoreDemo('{"version":1}')).toThrow();
});

for (const width of [390, 1440]) {
  test(`${width}: navegación real, borrador recuperable y pago con anticipo`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Un paso a la vez." }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Compromisos", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Cada compromiso, en su lugar." }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Cadena grande", exact: true })
      .click();
    await page
      .getByRole("link", { name: "Registrar pago", exact: true })
      .click();
    const amount = page.getByLabel("¿Cuánto pagaste?");
    await amount.fill("");
    await page.keyboard.press("Tab");
    await expect(amount).toHaveValue(/500\.000/);
    await amount.fill("750000");
    await page.getByRole("link", { name: /Salir y continuar/ }).click();
    await expect(page).toHaveURL("/");
    const before = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).accounts[0].balanceCents,
      DEMO_KEY,
    );
    expect(before).toBe(170000000);
    await page.reload();
    await page.getByRole("link", { name: /Retomar borrador/ }).click();
    await page
      .getByRole("button", { name: "Revisar borrador", exact: true })
      .click();
    await expect(amount).toHaveValue(/750\.000/);
    await page
      .getByRole("button", { name: "Revisar pago", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Así quedaría." }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Confirmar registro" }).click();
    await expect(
      page.getByRole("heading", { name: "Un pago menos, un respiro más." }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Mi dinero", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Tu dinero, claro." }),
    ).toBeVisible();
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      DEMO_KEY,
    );
    expect(saved.accounts[0].balanceCents).toBe(95000000);
    expect(saved.records).toHaveLength(1);
    expect(saved.draft).toBeNull();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("heading", { name: "Movimientos" })
      .scrollIntoViewIfNeeded();
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    if (width < 1024) {
      const nav = await page.getByRole("navigation").boundingBox();
      const last = await page.locator("main > footer").boundingBox();
      expect(last!.y + last!.height).toBeLessThan(nav!.y);
    }
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
  });
}

test("UI: efectivo insuficiente requiere decisión; saldo se actualiza como total", async ({
  page,
}) => {
  await page.goto("/pagos?compromiso=large");
  await page.getByRole("combobox", { name: "¿De dónde salió?" }).click();
  await page.getByRole("option", { name: /Efectivo/ }).click();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirmar registro" }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Continuar y dejarlo en $0", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  await page.getByRole("link", { name: "Mi dinero", exact: true }).click();
  await page.locator("details").last().locator("summary").click();
  await page.getByLabel("Saldo real de Efectivo").fill("1900000");
  await page.getByRole("button", { name: "Guardar saldo real" }).last().click();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    DEMO_KEY,
  );
  expect(saved.accounts[1].balanceCents).toBe(190000000);
  expect(saved.records.map((r: { kind: string }) => r.kind)).toEqual([
    "payment",
    "adjustment",
  ]);
});
