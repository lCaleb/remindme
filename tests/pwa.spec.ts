import { test, expect } from "@playwright/test";

test("la app instalada ofrece recuperación offline sin guardar páginas privadas", async ({ page, context, request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const metadata = await manifest.json();
  expect(metadata).toMatchObject({ name: "Remindme", display: "standalone", start_url: "/" });
  for (const icon of metadata.icons) {
    const response = await request.get(icon.src);
    expect(response.headers()["content-type"]).toContain("image/png");
    const [width, height] = icon.sizes.split("x").map(Number);
    const body = await response.body();
    expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([width, height]);
  }

  await page.goto("/");
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto("/compromisos");
  const paths = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries = await Promise.all(names.map(async name => (await caches.open(name)).keys()));
    return entries.flat().map(entry => new URL(entry.url).pathname);
  });
  expect(paths).toContain("/sin-conexion");
  expect(paths.some(path => path.endsWith(".css"))).toBe(true);
  expect(paths.every(path => path === "/sin-conexion" || path.startsWith("/_next/static/") && path.endsWith(".css"))).toBe(true);

  await context.setOffline(true);
  await page.goto("/mi-dinero");
  await expect(page.getByRole("heading", { name: "Sin conexión" })).toBeVisible();
  await page.getByText("Ayuda para volver").click();
  await expect(page.getByText(/busca el registro en el historial/)).toBeVisible();
  const api = await page.evaluate(() => fetch("/api/finance").then(() => "respuesta", () => "sin red"));
  expect(api).toBe("sin red");
  await context.setOffline(false);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Hoy, con calma.")).toBeVisible();
});

test("la actualización espera al cierre y conserva el formulario abierto", async ({page}) => {
  await page.goto("/compromisos/nuevo");
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const name = page.getByLabel("Nombre del compromiso", {exact:true});
  await name.fill("Conservar al actualizar");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js?revision=qa", {scope:"/",updateViaCache:"none"});
  });
  await expect.poll(() => page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe("installed");
  await expect(name).toHaveValue("Conservar al actualizar");
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith("/sw.js"))).toBe(true);
  const replacement = await page.context().newPage();
  await page.close();
  await replacement.goto("/");
  await expect.poll(() => replacement.evaluate(() => navigator.serviceWorker.controller?.scriptURL.includes("revision=qa"))).toBe(true);
});
