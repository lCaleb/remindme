import { existsSync } from "node:fs";

export function loadLocalEnvironment() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
}

/** @param {string} variable */
export function connectionOptions(variable) {
  const value = process.env[variable];
  if (!value || process.env.NEON_DATABASE_NAME !== "remindme") throw new Error("Configuración PostgreSQL incompleta.");
  const target = new URL(value);
  if (!["postgres:", "postgresql:"].includes(target.protocol) ||
      !target.hostname.endsWith(".neon.tech") ||
      decodeURIComponent(target.pathname) !== "/remindme" ||
      !["require", "verify-full"].includes(target.searchParams.get("sslmode"))) {
    throw new Error("La conexión debe apuntar a remindme en Neon y exigir TLS.");
  }
  if (variable === "DATABASE_URL" && decodeURIComponent(target.username) !== "remindme_runtime") {
    throw new Error("La aplicación requiere el rol de ejecución limitado.");
  }
  target.searchParams.set("sslmode", "verify-full");
  return { connectionString: target.toString(), connectionTimeoutMillis: 15000, query_timeout: 15000 };
}

/** @param {unknown} error */
export function databaseErrorCode(error) {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  return typeof code === "string" && /^[A-Z0-9_]+$/.test(code) ? code : "UNAVAILABLE";
}
