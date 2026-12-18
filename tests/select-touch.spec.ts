import {
  test,
  expect,
  devices,
  type Page,
  type Locator,
} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { savedState } from "./helpers/demo";

test.use({ ...devices["iPhone 13"] });

test("selecciones consecutivas con cambios de formulario no bloquean la pantalla", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Prueba de selectores");
  await selectWithTouch(page, "¿Qué debe hacer cada pago?", "Acumular dinero");
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
  await selectWithTouch(page, "¿Cómo se repite?", "Varios días de cada mes");
  await expect(page.getByLabel("Fecha inicial", { exact: true })).toBeVisible();
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
  await selectWithTouch(
    page,
    "Avisos de este compromiso",
    "Elegir anticipación propia",
  );
  await page.getByLabel("Días de anticipación", { exact: true }).fill("3");
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
  await page
    .getByLabel("Nombre del compromiso", { exact: true })
    .fill("Pantalla operable");
});

async function selectWithTouch(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).tap();
  await page.getByRole("option", { name: option, exact: true }).tap();
}

async function swipeList(page: Page, viewport: Locator) {
  const box = (await viewport.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height - 20;
  const distance = Math.min(200, box.height - 40);
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y, id: 1 }],
    });
    for (let step = 1; step <= 8; step++)
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y - (distance * step) / 8, id: 1 }],
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await session.detach();
  }
}

test("tocar selecciona una vez y tocar fuera cierra sin cambiar ni activar la página", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  const trigger = page.getByRole("combobox", {
    name: "¿Cómo se repite?",
    exact: true,
  });
  await trigger.tap();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page
    .getByRole("option", {
      name: "Cuotas programadas · número y frecuencia",
      exact: true,
    })
    .tap();
  await expect(trigger).toContainText("Cuotas programadas");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(trigger).toBeFocused();
  const navBox = (await page
    .getByRole("link", { name: "Mi dinero", exact: true })
    .boundingBox())!;
  await trigger.tap();
  await expect(page.locator("[data-select-dismiss]")).toBeVisible();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);
  const menu = (await page.getByRole("listbox").boundingBox())!;
  const x = navBox.x + navBox.width / 2,
    y = navBox.y + navBox.height / 2;
  expect(
    y > menu.y + menu.height ||
      y < menu.y ||
      x < menu.x ||
      x > menu.x + menu.width,
  ).toBe(true);
  await page.touchscreen.tap(x, y);
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(page.locator("[data-select-dismiss]")).toHaveCount(0);
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
  await expect(page).toHaveURL("/compromisos/nuevo");
  await expect(trigger).toContainText("Cuotas programadas");
  await expect(trigger).toBeFocused();
  const bounds = (await trigger.boundingBox())!;
  await trigger.tap();
  await page.touchscreen.tap(bounds.x + 10, bounds.y + 10);
  await expect(page.getByRole("listbox")).toBeHidden();
});

test("lista larga se arrastra sin seleccionar por accidente ni mover el fondo", async ({
  page,
}) => {
  await page.goto("/compromisos/nuevo");
  await selectWithTouch(
    page,
    "¿Cómo se repite?",
    "Cuotas programadas · número y frecuencia",
  );
  const trigger = page.getByRole("combobox", {
    name: "Número de cuotas o vueltas",
    exact: true,
  });
  await trigger.tap();
  const menu = page.getByRole("listbox"),
    viewport = menu.locator("[data-radix-select-viewport]");
  const bounds = (await menu.boundingBox())!;
  expect(bounds.height).toBeLessThanOrEqual(321);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(
    await page.evaluate(() => innerHeight),
  );
  expect(
    await page
      .getByRole("option")
      .first()
      .evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(48);
  const before = await viewport.evaluate((el) => el.scrollTop),
    bodyY = await page.evaluate(() => scrollY);
  await swipeList(page, viewport);
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(before);
  await expect(menu).toBeVisible();
  expect((await savedState(page)).forms["commitment-new"]).toMatchObject({
    schedule: { plan: { count: 12 } },
  });
  expect(await page.evaluate(() => scrollY)).toBe(bodyY);
  await page.getByRole("option", { name: "120 cuotas", exact: true }).tap();
  await expect(trigger).toContainText("120 cuotas");
  await expect(menu).toBeHidden();
});

test("64 opciones permiten llegar al final con el dedo y conservan el valor al cerrar", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.goto("/compromisos/nuevo");
  await selectWithTouch(
    page,
    "¿Cómo se repite?",
    "Cuotas programadas · número y frecuencia",
  );
  await selectWithTouch(page, "Número de cuotas o vueltas", "64 cuotas");
  await selectWithTouch(
    page,
    "¿Todas tienen el mismo importe?",
    "No, hay valores diferentes",
  );
  await page
    .getByLabel("Valor inicial para todas", { exact: true })
    .fill("95000");
  await page
    .getByRole("button", { name: "Definir valores diferentes", exact: true })
    .tap();
  const trigger = page.getByRole("combobox", {
    name: "Selecciona la cuota",
    exact: true,
  });
  await trigger.tap();
  const menu = page.getByRole("listbox"),
    viewport = menu.locator("[data-radix-select-viewport]");
  for (let swipe = 0; swipe < 40; swipe++) {
    const { top, max } = await viewport.evaluate((el) => ({
      top: el.scrollTop,
      max: el.scrollHeight - el.clientHeight,
    }));
    if (top >= max - 2) break;
    await swipeList(page, viewport);
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(top);
  }
  await expect
    .poll(() =>
      viewport.evaluate(
        (el) => el.scrollHeight - el.clientHeight - el.scrollTop,
      ),
    )
    .toBeLessThanOrEqual(2);
  await page.getByRole("option", { name: /^Cuota 64 ·/ }).tap();
  await expect(menu).toBeHidden();
  await expect(trigger).toContainText("Cuota 64");
  await trigger.tap();
  await page.touchscreen.tap(5, 5);
  await expect(menu).toBeHidden();
  await expect(trigger).toContainText("Cuota 64");
  expect((await savedState(page)).records).toEqual([]);
});

test("Escape restaura el foco y el menú conserva accesibilidad y movimiento reducido", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/componentes");
  const trigger = page.getByRole("combobox", {
    name: "¿De dónde salió?",
    exact: true,
  });
  await trigger.tap();
  await expect(page.getByRole("listbox")).toHaveCSS("animation-name", "none");
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(trigger).toBeFocused();
});
