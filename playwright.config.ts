import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["auth.spec.ts", "database.spec.ts", "server-finance.spec.ts", "push-db.spec.ts"],
  workers: 1,
  globalSetup: "./tests/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3218",
    browserName: "chromium",
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
    screenshot: "only-on-failure",
    storageState: "test-results/finance-fixture.json",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3218",
    url: "http://127.0.0.1:3218",
    reuseExistingServer: false,
    env: { REMINDME_MODE: "demo" },
  },
});
