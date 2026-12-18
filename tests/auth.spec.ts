import { test, expect } from "@playwright/test";
import { loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";
import AxeBuilder from "@axe-core/playwright";
import { safeReturnTo, userDemoKey } from "../src/lib/auth/navigation";

test("el regreso permanece en la app y las claves de demo se separan por usuario", () => {
  for (const value of [undefined, "https://example.com", "//example.com", "/\\example.com", "/auth/sign-in", "/api/auth/get-session", "/\nexample"]) expect(safeReturnTo(value)).toBe("/");
  expect(safeReturnTo("/compromisos/large?from=home")).toBe("/compromisos/large?from=home");
  expect(userDemoKey("one")).not.toBe(userDemoKey("two"));
  expect(userDemoKey("one")).not.toBe("remindme.demo.v1");
});

test("las pantallas financieras requieren sesión, incluso con cookie inventada", async ({ request, context }) => {
  for (const path of ["/", "/compromisos", "/mi-dinero", "/pagos?commitment=large", "/pagos/corregir?pago=sin-sesion"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, "http://127.0.0.1:3218").pathname).toBe("/auth/sign-in");
    expect(await response.text()).not.toContain("1.900.000");
  }
  await context.addCookies([{ name: "neon-auth.session_token", value: "not-a-valid-session", domain: "127.0.0.1", path: "/" }]);
  const response = await context.request.get("/compromisos", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
});

test("la instalación y la recuperación son públicas, incluso sin sesión", async ({ request }) => {
  for (const path of ["/manifest.webmanifest", "/sw.js", "/sin-conexion", "/pwa/apple-touch-icon.png"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(200);
  }
  expect((await request.get("/api/finance")).status()).toBe(401);
  expect((await request.post("/api/push",{data:{action:"check"}})).status()).toBe(401);
  expect((await request.get("/aviso/00000000-0000-0000-0000-000000000000",{maxRedirects:0})).status()).toBe(307);
});

for (const width of [390, 1440]) {
  test(`${width}: acceso Google legible, accesible y sin datos financieros`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
    await expect(page.getByRole("heading", { name: "Tu espacio, con calma." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
    await expect.poll(() => page.getByRole("button", { name: "Continuar con Google" }).locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(page.getByText("Saldo registrado", { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  });
}

test("la API no acepta una cookie de sesión inventada y no cachea la respuesta", async ({ request }) => {
  const response = await request.get("/api/auth/get-session?disableCookieCache=true", { headers: { Cookie: "neon-auth.session_token=not-a-valid-session" } });
  expect(response.ok()).toBe(true);
  expect(await response.json()).toBeNull();
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("la API financiera exige sesión antes de leer o aceptar datos", async ({ request }) => {
  for (const path of ["/api/accounts", "/api/finance"]) for (const method of ["GET", "POST"]) {
    const response = await request.fetch(path, { method, headers: { Origin: "http://127.0.0.1:3218", "Content-Type": "application/json" }, ...(method === "POST" ? { data: { ownerId: "forged" } } : {}) });
    expect(response.status()).toBe(401);
    expect(await response.json()).toMatchObject({ code: "UNAUTHENTICATED" });
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  const exported = await request.get("/api/finance/export");
  expect(exported.status()).toBe(401);
  expect(exported.headers()["cache-control"]).toContain("no-store");
});

test("el catálogo de muestras no forma parte de la app autenticada", async ({ request }) => {
  expect((await request.get("/componentes")).status()).toBe(404);
});

test("no permite iniciar sesión desde otro origen ni volver a un dominio ajeno", async ({ request }) => {
  const foreignOrigin = await request.post("/api/auth/sign-in/social", {
    headers: { Origin: "https://example.invalid" },
    data: { provider: "google", disableRedirect: true, callbackURL: "http://127.0.0.1:3218/" },
  });
  expect(foreignOrigin.status()).toBe(403);
  const foreignCallback = await request.post("/api/auth/sign-in/social", {
    headers: { Origin: "http://127.0.0.1:3218" },
    data: { provider: "google", disableRedirect: true, callbackURL: "https://example.invalid/" },
  });
  expect(foreignCallback.status()).toBe(403);
});

test("el botón inicia OAuth real con las credenciales propias de Google", async ({ page }) => {
  await page.goto("/auth/sign-in?returnTo=https://example.com");
  // Capturar el salto a Google: no entrar en una cuenta ni aceptar permisos automáticamente.
  let googleUrl = "";
  await page.route("**/remindme/auth/sign-in/social/init?*", async (route) => {
    const response = await route.fetch({ maxRedirects: 0 });
    googleUrl = response.headers().location ?? "";
    await route.fulfill({ contentType: "text/html", body: "<p>Proveedor Google alcanzado para la prueba</p>" });
  });
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect.poll(() => googleUrl).not.toBe("");
  const target = new URL(googleUrl);
  expect(target.origin).toBe("https://accounts.google.com");
  expect(target.searchParams.get("client_id")).toMatch(/\.apps\.googleusercontent\.com$/);
  loadLocalEnvironment();
  expect(target.searchParams.get("redirect_uri")).toBe(process.env.NEON_AUTH_BASE_URL?.replace(/\/$/, "") + "/callback/google");
  expect(target.searchParams.get("state")).toBeTruthy();
  expect(target.searchParams.get("scope")).toContain("openid");
});

test("un fallo al comenzar Google permite reintentar sin mostrar errores internos", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.route("**/api/auth/sign-in/social", (route) => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ message: "internal-private-detail" }) }));
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No pudimos iniciar sesión" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeEnabled();
  await expect(page.getByText("internal-private-detail")).toHaveCount(0);
});
