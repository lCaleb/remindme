import { defineConfig } from "@playwright/test";

// SQL checks only: no UI server, screenshots, or Google accounts.
export default defineConfig({ testDir: "./tests", testMatch: ["database.spec.ts", "server-finance.spec.ts", "push-db.spec.ts"], workers: 1, timeout: 120000 });
