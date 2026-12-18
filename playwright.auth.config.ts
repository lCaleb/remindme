import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testMatch: "auth.spec.ts",
  testIgnore: [],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3218",
    url: "http://127.0.0.1:3218/auth/sign-in",
    reuseExistingServer: false,
    env: { REMINDME_MODE: "auth" },
  },
});
