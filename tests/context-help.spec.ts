import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { emptyFinance } from "../src/lib/empty-finance";
import { DEMO_KEY } from "../src/lib/demo-finance";

for (const width of [390, 1440]) test(`${width}: Guíame es opcional y permite llevar dinero sin compromisos`, async ({ page }) => {
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: DEMO_KEY, state: emptyFinance() });
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const help = page.getByRole("button", { name: "Guíame", exact: true });
  await help.click();
  const dialog = page.getByRole("dialog", { name: "Tu primer paso" });
  await expect(dialog.getByRole("link", { name: "Organizar mi dinero" })).toHaveAttribute("href", "/mi-dinero/cuentas?crear=1");
  await expect(dialog.getByText(/Puedes usar solo tus saldos/)).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();
  await page.goto("/mi-dinero");
  await page.getByRole("button", { name: "Guíame", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Lleva tu dinero a tu ritmo" }).getByText(/No necesitas un compromiso/)).toBeVisible();
  await page.getByRole("button", { name: "Cerrar guía" }).click();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).commitments, DEMO_KEY)).toEqual([]);
});
