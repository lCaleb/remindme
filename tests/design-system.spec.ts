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
    test(`${colorScheme} ${width}: composición, contraste y semántica`, async ({ page }, testInfo) => {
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
      }
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(results.violations).toEqual([]);
      const panel = page.getByRole("region", { name: "Un paso a la vez." });
      await expect(panel).toHaveCSS("border-top-right-radius", "39px");
      await expect(panel).toHaveCSS("border-bottom-left-radius", "39px");
      await expect(panel).toHaveCSS("animation-name", "none");
      expect(await page.getByLabel("¿Cuánto pagaste?").evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(20);
      await page.screenshot({ path: testInfo.outputPath(`sistema-${colorScheme}-${width}.png`), fullPage: true });
    });
  }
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
  const tokenUsage = await page.evaluate(() => {
    document.documentElement.style.setProperty("--app-brand", "var(--app-content)");
    const button = [...document.querySelectorAll("button")].find(el => el.textContent === "Probar confirmación")!;
    const active = document.querySelector('[aria-current="page"]')!;
    return { background: getComputedStyle(button).backgroundColor, foreground: getComputedStyle(active).color };
  });
  expect(tokenUsage.background).toBe(tokenUsage.foreground);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [320, 1920]) {
    test(`${colorScheme} ${width}: selector propio, teclado y cierre`, async ({ page }, testInfo) => {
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
      await page.screenshot({ path: testInfo.outputPath(`selector-${colorScheme}-${width}.png`), fullPage: true });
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
