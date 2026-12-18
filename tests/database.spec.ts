import { testDatabase } from "./helpers/sql-options";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";
import { centsToDecimal, decimalToCents } from "../src/lib/finance-contracts";
import { ensureWorkspace, executeAccountCommand, parseAccountCommand, readAccounts, type AccountCommand } from "../src/lib/server/accounts";

loadLocalEnvironment();
let client: pg.PoolClient;
let pool: pg.Pool;
let owner: string;
function command(patch: Partial<AccountCommand> = {}): AccountCommand {
  return { id: randomUUID(), action: "create_account", expectedRevision: 0, account: { id: randomUUID(), name: "Cuenta de verificación", kind: "bank" }, ...patch };
}
async function asOwner(id: string) {
  await client.query("SELECT set_config('app.user_id', $1, true)", [id]);
  await ensureWorkspace(client, id);
}
async function rejectsSql(sql: string, params: unknown[], code: string) {
  await client.query("SAVEPOINT expected_error");
  await expect(client.query(sql, params)).rejects.toMatchObject({ code });
  await client.query("ROLLBACK TO SAVEPOINT expected_error");
  await client.query("RELEASE SAVEPOINT expected_error");
}

test.beforeAll(() => { pool = new pg.Pool({ ...testDatabase(), max: 2 }); });
test.beforeEach(async () => {
  client = await pool.connect();
  await client.query("BEGIN");
  owner = `verify:${randomUUID()}`;
  await asOwner(owner);
});
test.afterEach(async () => {
  await client.query("ROLLBACK");
  await client.query("BEGIN READ ONLY");
  await client.query("SELECT set_config('app.user_id', $1, true)", [owner]);
  expect((await client.query("SELECT count(*)::int AS n FROM remindme.workspaces WHERE owner_id=$1", [owner])).rows[0].n).toBe(0);
  await client.query("ROLLBACK");
  client.release();
});
test.afterAll(async () => { await pool.end(); });

test("decimal SQL/HTTP conserva centavos exactos y rechaza redondeos implícitos", async () => {
  for (const cents of [0, 1, 50, 8500050, 999999999999, 1000000000000]) expect(decimalToCents(centsToDecimal(cents))).toBe(cents);
  for (const value of ["1.001", "1e2", "-1.00", "1.000,00", "10000000000.01", "01.00", 1.23]) expect(() => decimalToCents(value)).toThrow();
  for (const cents of [0.5, -1, NaN, Infinity, 1000000000001]) expect(() => centsToDecimal(cents)).toThrow();
  for (const amount of ["0.001", "-0.01", "10000000000.01", "NaN", "Infinity"]) await rejectsSql("SELECT $1::remindme.cop_amount", [amount], "23514");
  expect((await client.query("SELECT $1::remindme.cop_amount AS value", ["85000.50"])).rows[0].value).toBe("85000.50");
});

test("usuario nuevo vacío; crear cuenta en cero y editar conserva saldo, fecha e identidad", async () => {
  expect(await readAccounts(client, owner)).toEqual({ revision: 0, accounts: [] });
  const create = command();
  const initial = await executeAccountCommand(client, owner, create);
  expect(initial.revision).toBe(1);
  expect(initial.accounts[0]).toMatchObject({ id: create.account.id, balance: "0.00", currency: "COP", reconciled: false });
  await client.query("UPDATE remindme.accounts SET balance=85000.50, updated_on='2026-12-01', reconciled=true WHERE owner_id=$1", [owner]);
  const edit = command({ action: "update_account", expectedRevision: 1, account: { ...create.account, name: "Mi efectivo", kind: "cash" } });
  const result = await executeAccountCommand(client, owner, edit);
  expect(result.accounts[0]).toMatchObject({ id: create.account.id, name: "Mi efectivo", kind: "cash", balance: "85000.50", updatedOn: "2026-12-01", reconciled: true });
});

test("reintento idéntico no duplica; mismo id con otro contenido y revisión vieja se rechazan", async () => {
  const input = command();
  const result = await executeAccountCommand(client, owner, input);
  expect(await executeAccountCommand(client, owner, input)).toEqual(result);
  await expect(executeAccountCommand(client, owner, { ...input, account: { ...input.account, name: "Otro nombre" } })).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  await expect(executeAccountCommand(client, owner, command())).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
  const counts = await client.query("SELECT (SELECT count(*)::int FROM remindme.audit_events) AS audit, (SELECT count(*)::int FROM remindme.command_receipts) AS receipts");
  expect(counts.rows[0]).toEqual({ audit: 1, receipts: 1 });
});

test("nombre libre y tipos de cuenta vigentes; no admite propietario, saldo o ids falsos del navegador", async () => {
  const input = command();
  expect(() => parseAccountCommand({ ...input, ownerId: "another-user" })).toThrow();
  expect(() => parseAccountCommand({ ...input, account: { ...input.account, balance: "999.00" } })).toThrow();
  expect(() => parseAccountCommand({ ...input, id: "not-an-id" })).toThrow();
  expect(() => parseAccountCommand({ ...input, account: { ...input.account, kind: "Bancolombia" } })).toThrow();
  await executeAccountCommand(client, owner, input);
  await expect(executeAccountCommand(client, owner, command({ expectedRevision: 1, account: { id: randomUUID(), name: input.account.name.toUpperCase(), kind: "wallet" } }))).rejects.toMatchObject({ code: "INVALID_ACCOUNT" });
});

test("RLS aísla dos usuarios y exige contexto; ids ajenos no se leen ni se editan", async () => {
  const input = command();
  await executeAccountCommand(client, owner, input);
  const second = `verify:${randomUUID()}`;
  await asOwner(second);
  expect((await readAccounts(client, second)).accounts).toEqual([]);
  expect((await client.query("SELECT * FROM remindme.accounts WHERE id=$1", [input.account.id])).rowCount).toBe(0);
  await expect(executeAccountCommand(client, second, command({ action: "update_account", account: input.account }))).rejects.toMatchObject({ code: "ACCOUNT_NOT_FOUND" });
  await rejectsSql("INSERT INTO remindme.accounts(owner_id,id,name,kind,updated_on) VALUES ($1,$2,'Ajena','bank',current_date)", [owner, randomUUID()], "42501");
  await rejectsSql("INSERT INTO remindme.command_receipts(owner_id,id,request_hash,result) VALUES ($1,$2,$3,'{}')", [second, input.id, "a".repeat(64)], "23503");
  // Same command and entity id are independent in a different owner namespace.
  const other = await executeAccountCommand(client, second, input);
  expect(other.accounts).toHaveLength(1);
  await client.query("SELECT set_config('app.user_id', '', true)");
  expect((await client.query("SELECT * FROM remindme.accounts")).rowCount).toBe(0);
});

test("rol de ejecución sin DDL, sin borrar ni alterar auditoría o migraciones", async () => {
  const role = (await client.query("SELECT rolsuper, rolcreatedb, rolcreaterole, rolbypassrls FROM pg_roles WHERE rolname=current_user")).rows[0];
  expect(role).toEqual({ rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolbypassrls: false });
  await rejectsSql("CREATE TABLE remindme.unauthorized(id integer)", [], "42501");
  await rejectsSql("DELETE FROM remindme.accounts", [], "42501");
  await rejectsSql("UPDATE remindme.audit_events SET payload='{}'", [], "42501");
  await rejectsSql("SELECT * FROM remindme_admin.migrations", [], "42501");
  await rejectsSql("SET ROLE remindme_owner", [], "42501");
  expect((await client.query("SELECT has_schema_privilege(current_user, 'neon_auth', 'USAGE') AS allowed")).rows[0].allowed).toBe(false);
});

test("dos conexiones serializan la creación del mismo espacio sin bloquear otro usuario", async () => {
  const second = await pool.connect();
  try {
    await second.query("BEGIN");
    await second.query("SET LOCAL lock_timeout='300ms'");
    await second.query("SELECT set_config('app.user_id', $1, true)", [owner]);
    await expect(ensureWorkspace(second, owner)).rejects.toMatchObject({ code: "55P03" });
    await second.query("ROLLBACK");
    await second.query("BEGIN");
    const other = `verify:${randomUUID()}`;
    await second.query("SELECT set_config('app.user_id', $1, true)", [other]);
    const result = await executeAccountCommand(second, other, command());
    expect(result.revision).toBe(1);
  } finally { await second.query("ROLLBACK"); second.release(); }
});

test("un fallo posterior revierte cuenta, revisión, auditoría y resultado juntos", async () => {
  const input = command();
  await client.query("SAVEPOINT mutation");
  await executeAccountCommand(client, owner, input);
  await expect(client.query("SELECT 1/0")).rejects.toMatchObject({ code: "22012" });
  await client.query("ROLLBACK TO SAVEPOINT mutation");
  expect(await readAccounts(client, owner)).toEqual({ revision: 0, accounts: [] });
  expect((await client.query("SELECT * FROM remindme.command_receipts")).rows).toEqual([]);
  expect((await client.query("SELECT * FROM remindme.audit_events")).rows).toEqual([]);
});
