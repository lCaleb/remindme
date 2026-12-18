import { test, expect } from "@playwright/test";
import { financeFailure } from "../src/lib/server/finance-http";
import { DependencyFailure } from "../src/lib/server/dependency-failure";
import { FinanceError } from "../src/lib/server/finance-error";
import { matchesSessionUser } from "../src/lib/auth/session-policy";

test("identidad esperada solo es precondición: no selecciona propietario y es obligatoria al guardar", () => {
  expect(matchesSessionUser("current", "current", true)).toBe(true);
  expect(matchesSessionUser("current", "previous", true)).toBe(false);
  expect(matchesSessionUser("current", null, true)).toBe(false);
  expect(matchesSessionUser("current", "", true)).toBe(false);
  expect(matchesSessionUser("current", null)).toBe(true);
});

test("fallos internos registran etapa/código y referencia sin datos privados", async () => {
  const original = console.error;
  const logs: string[] = [];
  console.error = (...args) => { logs.push(args.map(String).join(" ")); };
  try {
    const error = Object.assign(new Error("private-password SQL private-owner"), { code: "ECONNRESET" });
    const response = financeFailure(new DependencyFailure("database_connect", error));
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(body.reference).toBe(response.headers.get("X-Request-ID"));
    expect(JSON.parse(logs[0])).toEqual({ event: "finance_unavailable", reference: body.reference, stage: "database_connect", code: "ECONNRESET" });
    expect(JSON.stringify(body) + logs.join("")).not.toMatch(/private-password|private-owner|SQL/);
    expect(new DependencyFailure("session", { status: 503 }).code).toBe("HTTP_503");
    expect(new DependencyFailure("session", { code: "credential should never be a code" }).code).toBe("UNAVAILABLE");
    expect(financeFailure(new FinanceError(401, "UNAUTHENTICATED", "Inicia sesión.")).status).toBe(401);
    expect(logs).toHaveLength(1);
  } finally { console.error = original; }
});
