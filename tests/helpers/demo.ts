import type { Page } from "@playwright/test";
import { DEMO_KEY, type DemoState } from "../../src/lib/demo-finance";
export async function savedState(page: Page): Promise<DemoState> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    DEMO_KEY,
  );
}
export async function choose(page: Page, label: string, name: string | RegExp) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page
    .getByRole("option", { name, exact: typeof name === "string" })
    .click();
}
