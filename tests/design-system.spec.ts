import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { formatMoney, parseMoney } from "../src/lib/money";

test("importes: precisión decimal, límites y textos ambiguos", () => {
  expect(parseMoney("$ 1.900.000,50")).toEqual({ valid: true, cents: 190000050 });
  expect(parseMoney("0")).toEqual({ valid: true, cents: 0 });
  expect(parseMoney("")).toEqual({ valid: true, cents: null });
  expect(parseMoney(formatMoney(Number.MAX_SAFE_INTEGER))).toEqual({ valid: true, cents: Number.MAX_SAFE_INTEGER });
  for (const value of ["-500", "hola500", "1,000.50", "500,123", "9007199254740992"]) expect(parseMoney(value)).toEqual({ valid: false });
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [320, 390, 1024, 1280, 1920]) {
    test(`${colorScheme} ${width}: composición, contraste y semántica`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/sistema-visual");
      await expect(page.getByRole("heading", { name: "Nuestro lenguaje visual." })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const navigation = page.getByRole("navigation", { name: "Navegación principal" });
      if (width >= 1024) {
        const nav = await navigation.boundingBox();
        const panelBox = await page.getByRole("region", { name: "Un paso a la vez." }).boundingBox();
        expect(nav!.x + nav!.width).toBeLessThan(panelBox!.x);
        const header = page.locator("main > header");
        await expect(header).toHaveCSS("display", "flex");
      } else {
        await expect(navigation).toHaveCSS("grid-template-columns", /\S+ \S+ \S+/);
        const nav = await navigation.boundingBox();
        expect(Math.abs(nav!.y + nav!.height + 12 - 900)).toBeLessThanOrEqual(1);
      }
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(results.violations).toEqual([]);
      const panel = page.getByRole("region", { name: "Un paso a la vez." });
      await expect(panel).toHaveCSS("border-top-right-radius", "39px");
      await expect(panel).toHaveCSS("border-bottom-left-radius", "39px");
      await expect(panel).toHaveCSS("animation-name", "none");
      expect(await page.getByLabel("¿Cuánto pagaste?").evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(20);
    });
  }
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [390, 844]) {
    test(`${colorScheme} ${width}: vidrio salvia conserva estado y espacio`, async ({ page }) => {
      const height = width === 390 ? 844 : 390;
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/sistema-visual");
      await page.evaluate(() => document.documentElement.style.setProperty("--app-safe-bottom", "34px"));
      const amount = page.getByLabel("¿Cuánto pagaste?");
      await amount.fill("750000");
      await page.keyboard.press("Tab");
      const source = page.getByRole("combobox", { name: "¿De dónde salió?" });
      await source.click();
      await page.getByRole("option", { name: /Efectivo/ }).click();
      await page.getByRole("button", { name: "Mi dinero", exact: true }).click();
      const nav = page.getByRole("navigation", { name: "Navegación principal" });
      await expect(nav).toHaveCount(1);
      await expect(nav).toHaveCSS("border-top-left-radius", "32px");
      await expect(nav).toHaveCSS("backdrop-filter", "blur(28px) saturate(1.35)");
      await expect(page.getByRole("button", { name: "Mi dinero", exact: true })).toHaveAttribute("aria-current", "page");
      await expect(amount).toHaveValue(/750\.000/);
      await expect(source).toContainText("Efectivo");
      await expect.poll(async () => {
        const bounds = await nav.boundingBox();
        return Math.round(height - bounds!.y - bounds!.height);
      }).toBe(46);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const content = await page.getByRole("alert").filter({ hasText: "Ejemplo de un error" }).boundingBox();
      const bounds = await nav.boundingBox();
      expect(content!.y + content!.height).toBeLessThan(bounds!.y);
      expect(bounds!.width).toBeLessThanOrEqual(Math.min(width - 24, 416));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(scan.violations).toEqual([]);

    });
  }
}

test("la navegación elegida conserva el lateral de escritorio", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/sistema-visual");
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(nav).toHaveCount(1);
  await expect(nav).toHaveCSS("backdrop-filter", "none");
  const bounds = await nav.boundingBox();
  const panel = await page.getByRole("region", { name: "Un paso a la vez." }).boundingBox();
  expect(bounds!.x + bounds!.width).toBeLessThan(panel!.x);
  await expect(nav).toHaveCount(1);
});

test("el indicador flotante se desplaza horizontalmente sin saltar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await page.goto("/sistema-visual");
  const indicator = page.getByTestId("navigation-indicator");
  const start = (await indicator.boundingBox())!.x;
  const target = page.getByRole("button", { name: "Mi dinero", exact: true });
  const end = (await target.boundingBox())!.x;
  await target.click();
  await expect(target).toHaveAttribute("aria-current", "page");
  const samples = await indicator.evaluate(async (el) => {
    const positions: number[] = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame);
      positions.push(el.getBoundingClientRect().x);
    }
    return positions;
  });
  expect(samples.some(x => x > start + 1 && x < end - 1)).toBe(true);
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - end)).toBeLessThan(1);
  await expect(indicator).toHaveAttribute("aria-hidden", "true");
  await page.getByRole("button", { name: "Inicio", exact: true }).click();
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - start)).toBeLessThan(1);
});

test("el indicador respeta movimiento reducido y se alinea al girar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sistema-visual");
  const indicator = page.getByTestId("navigation-indicator");
  await expect(indicator).toHaveCSS("transition-duration", "0s");
  await expect(indicator.locator("span")).toHaveCSS("animation-name", "none");
  const target = page.getByRole("button", { name: "Compromisos", exact: true });
  await target.click();
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - (await target.boundingBox())!.x)).toBeLessThan(1);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - (await target.boundingBox())!.x)).toBeLessThan(1);
});

for (const width of [390, 844]) {
  test(`barra fija ${width}: scroll, espacio reservado y área segura`, async ({ page }) => {
    const height = width === 390 ? 844 : 390;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/sistema-visual");
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    await page.evaluate(() => document.documentElement.style.setProperty("--app-safe-bottom", "34px"));
    await expect(nav.locator("..")).toHaveCSS("padding-bottom", "46px");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const lastContent = page.getByRole("alert").filter({ hasText: "Ejemplo de un error" });
    const lastBox = await lastContent.boundingBox();
    const navBox = await nav.boundingBox();
    expect(lastBox!.y + lastBox!.height).toBeLessThan(navBox!.y);
    expect(Math.abs(navBox!.y + navBox!.height + 46 - height)).toBeLessThanOrEqual(1);
    const clearance = await page.locator("main").evaluate(el => parseFloat(getComputedStyle(el).paddingBottom));
    expect(clearance).toBeGreaterThanOrEqual(navBox!.height + 31);
    const amount = page.getByLabel("¿Cuánto pagaste?");
    await amount.focus();
    await amount.evaluate(el => el.scrollIntoView({ block: "end" }));
    const amountBox = await amount.boundingBox();
    const afterFocus = await nav.boundingBox();
    expect(amountBox!.y + amountBox!.height).toBeLessThan(afterFocus!.y);
    await page.getByRole("button", { name: "Mi dinero", exact: true }).click();
    await expect(page.getByRole("button", { name: "Mi dinero", exact: true })).toHaveAttribute("aria-current", "page");
  });
}

test("importe editable, restauración al salir, cero explícito y error", async ({ page }) => {
  await page.goto("/sistema-visual");
  const amount = page.getByLabel("¿Cuánto pagaste?");
  await amount.fill("");
  await page.keyboard.press("Tab");
  await expect(amount).toHaveValue(/500\.000/);
  await amount.fill("0");
  await page.keyboard.press("Tab");
  await expect(amount).toHaveValue(/\$\s*0/);
  await expect(page.getByRole("button", { name: "Probar confirmación" })).toBeDisabled();
  await page.getByRole("button", { name: "Restaurar ejemplo" }).click();
  await expect(amount).toHaveValue(/500\.000/);
  await expect(amount).not.toHaveAttribute("aria-invalid", "true");
  await amount.fill("750000,50");
  await page.keyboard.press("Tab");
  await expect(amount).toHaveValue(/750\.000,5/);
  await amount.fill("750000abc");
  await page.keyboard.press("Tab");
  await expect(amount).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Probar confirmación" })).toBeDisabled();
});

test("origen, aviso de saldo y confirmación operables con teclado", async ({ page }) => {
  await page.goto("/sistema-visual");
  const source = page.getByLabel("¿De dónde salió?");
  await source.click();
  await page.getByRole("option", { name: /Efectivo/ }).click();
  await expect(page.getByText("Tu saldo registrado no alcanza", { exact: true })).toBeVisible();
  await source.click();
  await page.getByRole("option", { name: "Sin descontar de mis saldos" }).click();
  await expect(page.getByText("Tus cuentas no cambiarían.")).toBeVisible();
  await page.getByRole("button", { name: "Probar confirmación" }).focus();
  expect(await page.getByRole("button", { name: "Probar confirmación" }).evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Así se siente una confirmación")).toBeVisible();
  await page.getByRole("button", { name: "Mi dinero", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Mi dinero", exact: true })).toHaveAttribute("aria-current", "page");
  await page.evaluate(() => {
    document.documentElement.style.setProperty("--app-brand", "var(--app-content)");
  });
  await expect.poll(() => page.evaluate(() => {
    const button = [...document.querySelectorAll("button")].find(el => el.textContent === "Probar confirmación")!;
    const active = document.querySelector('[aria-current="page"]')!;
    return getComputedStyle(button).backgroundColor === getComputedStyle(active).color;
  })).toBe(true);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [320, 1920]) {
    test(`${colorScheme} ${width}: selector propio, teclado y cierre`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/sistema-visual");
      const source = page.getByRole("combobox", { name: "¿De dónde salió?" });
      await source.click();
      const menu = page.getByRole("listbox");
      await expect(menu).toBeVisible();
      await expect(page.getByRole("option")).toHaveCount(3);
      await expect(page.locator("select:visible")).toHaveCount(0);
      const bounds = await menu.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(results.violations).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(source).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(menu).toBeVisible();
      await expect(page.getByRole("option", { name: /Bancolombia/ })).toBeFocused();
      await page.keyboard.press("End");
      await expect(page.getByRole("option", { name: "Sin descontar de mis saldos" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(source).toContainText("Sin descontar de mis saldos");
      await expect(menu).toBeHidden();
      await source.click();
      await expect(page.getByRole("option", { name: "Sin descontar de mis saldos" })).toBeFocused();
      await page.mouse.click(5, 5);
      await expect(menu).toBeHidden();
    });
  }
}
