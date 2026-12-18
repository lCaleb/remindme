import { initialDemo } from "./fixtures/initial-finance";
import { choose, savedState } from "./helpers/demo";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  adjustBalance,
  available,
  balance,
  beginCorrection,
  confirmPayment,
  localToday,
  newDraft,
  paymentError,
  restoreDemo,
  type Commitment,
  type DemoState,
} from "../src/lib/demo-finance";
import {
  recordMovement,
  reserveMoney,
  saveCommitment,
  startReservedPayment,
  type MoneyOperation,
} from "../src/lib/demo-operations";
import { expandSchedule } from "../src/lib/demo-schedule";

const moneyOp = (
  state: DemoState,
  patch: Partial<MoneyOperation> = {},
): MoneyOperation => ({
  id: crypto.randomUUID(),
  kind: "income",
  accountId: state.accounts[0].id,
  targetId: state.accounts[1].id,
  commitmentId: "large",
  amountCents: 190000000,
  category: "Salario",
  date: localToday(),
  note: "Ejemplo",
  allowZero: false,
  ...patch,
});
const custom = (patch: Partial<Commitment> = {}): Commitment => ({
  id: "custom",
  name: "Compromiso de ejemplo",
  kind: "debt",
  pinned: false,
  capitalCents: 0,
  pendingBreakdownCents: 0,
  installments: [
    { date: "2026-12-05", remainingCents: 5000000, originalCents: 5000000 },
  ],
  ...patch,
});

test("programación: fechas explícitas, recurrencia con fin y excepciones", () => {
  let state = saveCommitment(initialDemo(), custom());
  expect(state.commitments.at(-1)!.capitalCents).toBe(5000000);
  const recurring = custom({
    installments: [],
    schedule: {
      mode: "recurring",
      start: "2026-12-01",
      end: "2027-02-28",
      days: [5, 20, 31],
      amountCents: 4000000,
      exceptions: [
        { date: "2026-12-05", skip: true, movedTo: null, amountCents: null },
        {
          date: "2026-12-20",
          skip: false,
          movedTo: "2026-12-22",
          amountCents: 6000000,
        },
      ],
    },
  });
  const result = expandSchedule(recurring, "2027-12-31");
  expect(result.installments.some((r) => r.date === "2026-12-05")).toBe(false);
  expect(
    result.installments.find((r) => r.date === "2026-12-22")?.remainingCents,
  ).toBe(6000000);
  expect(result.installments.some((r) => r.date === "2027-02-28")).toBe(true);
  expect(result.installments.some((r) => r.date > "2027-02-28")).toBe(false);
  state = saveCommitment(state, { ...recurring, id: "recurrent" });
  expect(restoreDemo(JSON.stringify(state)).commitments).toHaveLength(5);
});

test("ahorro sin fin: aumenta acumulado y mantiene próxima cuota; deuda personalizada puede tener intereses", () => {
  let state = saveCommitment(
    initialDemo(),
    custom({
      kind: "saving",
      accumulatedCents: 1000000,
      goalCents: null,
      installments: [],
      schedule: {
        mode: "recurring",
        start: "2026-12-01",
        end: null,
        days: [5],
        amountCents: 4000000,
        exceptions: [],
      },
    }),
  );
  state.draft = { ...newDraft(state, "custom"), amountCents: 6000000 };
  state = confirmPayment(state, false);
  const saving = state.commitments.at(-1)!;
  expect(saving.accumulatedCents).toBe(7000000);
  expect(saving.capitalCents).toBe(0);
  expect(
    saving.installments.filter((r) => r.remainingCents > 0).length,
  ).toBeGreaterThan(0);
  state = saveCommitment(
    state,
    custom({
      id: "loan",
      typeName: "Préstamo familiar",
      interestBearing: true,
      capitalCents: 50000000,
    }),
  );
  state.draft = { ...newDraft(state, "loan"), bankMode: "pending" };
  const paid = confirmPayment(state, false);
  expect(paid.commitments.at(-1)!.capitalCents).toBe(50000000);
  expect(paid.commitments.at(-1)!.pendingBreakdownCents).toBe(5000000);
});

test("reparto atómico: una sola salida; una parte inválida no altera nada", () => {
  const state = initialDemo();
  state.draft = {
    ...newDraft(state, "large"),
    allocations: [newDraft(state, "small")],
  };
  const next = confirmPayment(state, false);
  expect(next.accounts[0].balanceCents).toBe(100000000);
  expect(next.records).toHaveLength(1);
  expect(next.records[0].applications).toHaveLength(2);
  expect(next.commitments[0].installments[0].remainingCents).toBe(0);
  expect(next.commitments[1].installments[0].remainingCents).toBe(0);
  const correcting = beginCorrection(next, next.records[0].id);
  correcting.draft = {
    ...correcting.draft!,
    amountCents: 45000000,
    correctionReason: "Corregir solo la primera parte",
  };
  expect(confirmPayment(correcting, false).accounts[0].balanceCents).toBe(
    105000000,
  );
  state.draft.allocations![0].amountCents = 99999999999;
  expect(() => confirmPayment(state, false)).toThrow();
  expect(state.accounts[0].balanceCents).toBe(170000000);
});

test("reservar separa libre; pagar descuenta una vez y libera la reserva", () => {
  const state = initialDemo();
  const next = reserveMoney(
    state,
    "bank",
    [{ commitmentId: "large", amountCents: 50000000 }],
    "r",
  );
  expect(balance(next)).toBe(balance(state));
  expect(available(next, "bank")).toBe(120000000);
  expect(next.commitments).toEqual(state.commitments);
  const started = startReservedPayment(next, "bank");
  const paid = confirmPayment(started, false);
  expect(paid.accounts[0].balanceCents).toBe(120000000);
  expect(paid.reservations).toEqual([]);
  expect(available(paid, "bank")).toBe(120000000);
  expect(() =>
    reserveMoney(
      state,
      "cash",
      [{ commitmentId: "large", amountCents: 50000000 }],
      "over",
    ),
  ).toThrow(/superan/);
});

test("ingreso, gasto y transferencia propios tienen efectos distintos e idempotentes", () => {
  const state = initialDemo(),
    income = moneyOp(state);
  const withIncome = recordMovement(state, income);
  expect(withIncome.accounts[0].balanceCents).toBe(360000000);
  expect(recordMovement(withIncome, income)).toEqual(withIncome);
  const transfer = moneyOp(withIncome, {
    kind: "transfer",
    amountCents: 10000000,
  });
  const transferred = recordMovement(withIncome, transfer);
  expect(balance(transferred)).toBe(balance(withIncome));
  expect(transferred.accounts[1].balanceCents).toBe(30000000);
  const spent = recordMovement(
    transferred,
    moneyOp(transferred, {
      kind: "expense",
      amountCents: 6000000,
      category: "Transporte",
    }),
  );
  expect(spent.accounts[0].balanceCents).toBe(344000000);
  expect(() =>
    recordMovement(
      state,
      moneyOp(state, {
        kind: "transfer",
        accountId: "cash",
        targetId: "bank",
        amountCents: 50000000,
      }),
    ),
  ).toThrow(/crear dinero/);
});

test("desembolso de cadena suma dinero recibido sin cubrir aportes", () => {
  const state = initialDemo();
  const next = recordMovement(
    state,
    moneyOp(state, { kind: "disbursement", amountCents: 500000000 }),
  );
  expect(next.commitments[0].disbursedCents).toBe(500000000);
  expect(next.commitments[0].installments).toEqual(
    state.commitments[0].installments,
  );
  expect(next.accounts[0].balanceCents).toBe(670000000);
});

test("corregir mantiene original hasta confirmar; sustitución deja dos registros y un solo efecto", () => {
  let state = initialDemo();
  state.draft = newDraft(state, "large");
  state = confirmPayment(state, false);
  const originalId = state.records[0].id;
  const correcting = beginCorrection(state, originalId);
  correcting.draft = {
    ...correcting.draft!,
    amountCents: 75000000,
    correctionReason: "Importe digitado incorrectamente",
  };
  expect(correcting.accounts).toEqual(state.accounts);
  expect(correcting.records[0].status).toBe("active");
  const corrected = confirmPayment(correcting, false);
  expect(corrected.accounts[0].balanceCents).toBe(95000000);
  expect(corrected.records.map((r) => r.status)).toEqual([
    "corrected",
    "active",
  ]);
  expect(corrected.records[1].correctsId).toBe(originalId);
  expect(corrected.records[1].correctionReason).toContain("incorrectamente");
  expect(confirmPayment(corrected, false)).toEqual(corrected);
  const afterAdjustment = adjustBalance(state, "bank", 140000000);
  expect(() => beginCorrection(afterAdjustment, originalId)).toThrow(
    /posteriores/,
  );
  expect(
    paymentError(
      { ...correcting, revision: correcting.revision + 1 },
      { ...correcting.draft!, revision: correcting.revision + 1 },
    ),
  ).toMatch(/posteriores/);
});

test("edición conserva historial aplicado; formato anterior conserva datos al ampliar el demo", () => {
  let state = initialDemo();
  state.draft = newDraft(state, "large");
  state = confirmPayment(state, false);
  expect(() =>
    saveCommitment(state, {
      ...state.commitments[0],
      installments: [{ date: localToday(), remainingCents: 1 }],
    }),
  ).toThrow(/ya tiene pagos/);
  expect(
    saveCommitment(state, {
      ...state.commitments[0],
      name: "Cadena renombrada",
    }).commitments[0].name,
  ).toBe("Cadena renombrada");
  const legacy = { ...initialDemo() } as Partial<DemoState>;
  delete legacy.reservations;
  delete legacy.forms;
  delete legacy.categories;
  delete legacy.counterparts;
  delete legacy.settings;
  const restored = restoreDemo(JSON.stringify(legacy));
  expect(restored.accounts[0].balanceCents).toBe(170000000);
  expect(restored.reservations).toEqual([]);
  expect(restored.settings.inactivityDays).toBe(46);
});

test("crear, recargar borrador, revisar y editar un compromiso personalizado", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Internet · ejemplo");
  await page.getByText("Crear un tipo", { exact: true }).click();
  await page.getByLabel("Nombre del tipo", { exact: true }).fill("Servicio del hogar");
  await page.getByRole("button", { name: "Guardar y usar tipo", exact: true }).click();
  await page.getByLabel("Importe de cuota 1", { exact: true }).fill("85000");
  await page.reload();
  await expect(
    page.getByLabel("Nombre del compromiso", { exact: true }),
  ).toHaveValue("Internet · ejemplo");
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Revisa tu compromiso." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByRole("heading", { name: "Internet · ejemplo", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Editar compromiso/ }).click();
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Internet actualizado · ejemplo");
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Internet actualizado · ejemplo",
      exact: true,
    }),
  ).toBeVisible();
  expect((await savedState(page)).commitments).toHaveLength(4);
});

test("UI: ahorro recurrente con varios días, fin opcional y excepción", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/compromisos/nuevo");
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Viaje · ejemplo");
  await choose(page, "¿Qué debe hacer cada pago?", "Acumular dinero");
  await choose(page, "¿Cómo se repite?", "Varios días de cada mes");
  await page.getByLabel("Fecha inicial", { exact: true }).fill("2026-12-01");
  await page.getByLabel("Importe de cada aporte").fill("40000");
  await page.getByRole("checkbox", { name: "20", exact: true }).check();
  await page.getByRole("button", { name: "Añadir excepción" }).click();
  await page.getByLabel("Fecha original de excepción 1").fill("2026-12-05");
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByRole("heading", { name: "Viaje · ejemplo", exact: true }),
  ).toBeVisible();
  const item = (await savedState(page)).commitments.at(-1)!;
  expect(item.kind).toBe("saving");
  expect(item.schedule?.days).toEqual([5, 20]);
  expect(item.schedule?.end).toBeNull();
  expect(item.installments.some((r) => r.date === "2026-12-05")).toBe(false);
});

for (const width of [390, 1440])
  test(`${width}: reparto y corrección auditada de un solo pago`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pagos");
    await page.getByRole("button", { name: /Cadena grande/ }).click();
    await page
      .locator("summary")
      .filter({ hasText: "Repartir entre compromisos" })
      .click();
    await page
      .getByRole("checkbox", { name: "Incluir Cadena pequeña", exact: true })
      .check();
    await page
      .getByRole("button", { name: "Revisar pago", exact: true })
      .click();
    await page.getByRole("button", { name: "Confirmar registro" }).click();
    await page.getByRole("link", { name: "Mi dinero", exact: true }).click();
    await page.getByRole("button", { name: "Corregir este pago" }).click();
    await page
      .getByRole("button", { name: "Revisar borrador", exact: true })
      .click();
    await page.getByLabel("¿Cuánto pagaste?").fill("450000");
    await page
      .getByLabel("Motivo de la corrección")
      .fill("Corregir importe de la cadena grande");
    expect((await savedState(page)).accounts[0].balanceCents).toBe(100000000);
    await page
      .getByRole("button", { name: "Revisar pago", exact: true })
      .click();
    await page.getByRole("button", { name: "Confirmar registro" }).click();
    await expect(
      page.getByText("Corrección confirmada", { exact: true }),
    ).toBeVisible();
    const state = await savedState(page);
    expect(state.accounts[0].balanceCents).toBe(105000000);
    expect(state.records.map((r) => r.status)).toEqual(["corrected", "active"]);
    expect(state.commitments[0].installments[0].remainingCents).toBe(5000000);
  });

test("ingreso seguido de reservas y pago: una salida y cuotas pendientes mientras se reserva", async ({
  page,
}) => {
  await page.goto("/mi-dinero/movimiento?tipo=income");
  await page.getByLabel("Importe del movimiento").fill("1900000");
  await page
    .getByRole("button", { name: "Revisar movimiento", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await page.getByRole("link", { name: "Reservar para compromisos" }).click();
  await page
    .getByLabel("Reservar para Cadena grande", { exact: true })
    .fill("500000");
  await page
    .getByLabel("Reservar para Cadena pequeña", { exact: true })
    .fill("200000");
  await page
    .getByRole("button", { name: "Revisar reservas", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar reservas" }).click();
  let state = await savedState(page);
  expect(state.accounts[0].balanceCents).toBe(360000000);
  expect(state.commitments[0].installments[0].remainingCents).toBe(50000000);
  expect(available(state, "bank")).toBe(290000000);
  await page
    .getByRole("button", { name: "Usar reservas para registrar un pago" })
    .click();
  await page
    .getByRole("button", { name: "Revisar borrador", exact: true })
    .click();
  await page.getByRole("button", { name: "Revisar pago", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar registro" }).click();
  state = await savedState(page);
  expect(state.accounts[0].balanceCents).toBe(290000000);
  expect(state.reservations).toEqual([]);
  expect(state.records.map((r) => r.kind)).toEqual(["income", "payment"]);
});

test("cuentas, categorías, transferencia, gasto y desembolso tienen pantallas operables", async ({
  page,
}) => {
  await page.goto("/mi-dinero/cuentas");
  await page.locator("summary").filter({ hasText: "Crear cuenta" }).click();
  await page
    .getByLabel("Nombre de la nueva cuenta")
    .fill("Billetera de prueba");
  await page.getByRole("button", { name: "Crear cuenta en $0" }).click();
  await expect(page.getByText("Cuenta creada", { exact: true })).toBeVisible();
  await page.goto("/mi-dinero/categorias");
  await page.locator("summary").filter({ hasText: "Crear categoría" }).click();
  await page.getByLabel("Nueva categoría").fill("Mascota de prueba");
  await page.getByRole("button", { name: "Añadir categoría" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Mascota de prueba" }),
  ).toBeVisible();
  await page.goto("/mi-dinero/movimiento?tipo=transfer");
  await page.getByLabel("Importe del movimiento").fill("100000");
  await choose(page, "Cuenta de destino", /Billetera de prueba/);
  await page
    .getByRole("button", { name: "Revisar movimiento", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await expect(
    page.getByRole("heading", { name: "Movimiento registrado." }),
  ).toBeVisible();
  await page.goto("/mi-dinero/movimiento?tipo=expense");
  await page.getByLabel("Importe del movimiento").fill("20000");
  await choose(page, "Categoría", "Mascota de prueba");
  await page
    .getByRole("button", { name: "Revisar movimiento", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await expect(
    page.getByRole("heading", { name: "Movimiento registrado." }),
  ).toBeVisible();
  await page.goto("/mi-dinero/movimiento?tipo=disbursement&compromiso=large");
  await page.getByLabel("Importe del movimiento").fill("5000000");
  await page
    .getByRole("button", { name: "Revisar movimiento", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar movimiento" }).click();
  await expect(
    page.getByRole("heading", { name: "Movimiento registrado." }),
  ).toBeVisible();
  const state = await savedState(page);
  expect(state.accounts).toHaveLength(3);
  expect(state.records.map((r) => r.kind)).toEqual([
    "transfer",
    "expense",
    "disbursement",
  ]);
  expect(state.commitments[0].disbursedCents).toBe(500000000);
});

test("contrapartes reutilizables y copiar no registra pagos", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contrapartes");
  await page
    .locator("summary")
    .filter({ hasText: "Crear contraparte" })
    .click();
  await page.getByLabel("Nombre de la contraparte").fill("Persona de prueba");
  await page.getByLabel("Banco o medio de pago").fill("Banco ficticio");
  await page
    .getByLabel("Cuenta, referencia o instrucciones de pago")
    .fill("000111222 · ejemplo");
  await page.getByRole("button", { name: "Guardar contraparte" }).click();
  await page
    .getByRole("button", { name: "Copiar datos", exact: true })
    .last()
    .click();
  await expect(
    page.getByText("Datos copiados. Esto no confirma ningún pago.", {
      exact: true,
    }),
  ).toBeVisible();
  const state = await savedState(page);
  expect(state.counterparts).toHaveLength(2);
  expect(state.records).toEqual([]);
  expect(state.accounts[0].balanceCents).toBe(170000000);
  await page.goto("/compromisos/large/editar");
  await choose(page, "Contraparte y datos de pago", "Persona de prueba");
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByRole("region", { name: "Datos de pago" }),
  ).toContainText("000111222");
});

test("preferencias persistidas sin envíos y excepciones por compromiso", async ({
  page,
}) => {
  await page.goto("/ajustes");
  await expect(
    page.getByLabel("Primer aviso de inactividad, en días"),
  ).toHaveValue("46");
  await page.getByLabel("Primer aviso de inactividad, en días").fill("60");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await page.reload();
  await expect(
    page.getByLabel("Primer aviso de inactividad, en días"),
  ).toHaveValue("60");
  await page.goto("/compromisos/small/editar");
  await choose(page, "Avisos de este compromiso", "Elegir anticipación propia");
  await page.getByLabel("Días de anticipación", { exact: true }).fill("4");
  await page
    .getByRole("button", { name: "Revisar compromiso", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar compromiso" }).click();
  await expect(
    page.getByText(/Avisos de vencimiento: 4 días antes/),
  ).toBeVisible();
  expect((await savedState(page)).settings.inactivityDays).toBe(60);
});

for (const width of [390, 1440])
  test(`${width}: nuevas pantallas sin overflow ni infracciones automáticas de accesibilidad`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    for (const path of [
      "/compromisos/nuevo",
      "/calendario",
      "/mi-dinero/movimiento",
      "/reservas",
      "/contrapartes",
      "/ajustes",
      "/mi-dinero/cuentas",
      "/mi-dinero/categorias",
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      ).toBe(true);
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze()
        ).violations,
        path,
      ).toEqual([]);
    }
  });

test("calendario cambia de mes y abre el compromiso vigente", async ({
  page,
}) => {
  await page.goto("/calendario");
  await page
    .getByRole("button", { name: /5 de diciembre de 2026, 1 compromisos/ })
    .click();
  await page.getByRole("link", { name: "Cadena grande", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Cadena grande", exact: true }),
  ).toBeVisible();
  await page.goto("/calendario");
  await page.getByRole("button", { name: "Mes siguiente" }).click();
  await expect(
    page.getByRole("heading", { name: "enero de 2027", exact: true }),
  ).toBeVisible();
});
