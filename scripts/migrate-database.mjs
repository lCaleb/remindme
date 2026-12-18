import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import pg from "pg";
import { connectionOptions, databaseErrorCode, loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";

loadLocalEnvironment();
let client;
try {
  client = new pg.Client(connectionOptions("DATABASE_ADMIN_URL"));
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(hashtext('remindme.schema.migrations'))");
  await client.query("CREATE SCHEMA IF NOT EXISTS remindme_admin");
  await client.query(`CREATE TABLE IF NOT EXISTS remindme_admin.migrations (
    name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
  const role = await client.query("SELECT rolcanlogin, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls FROM pg_roles WHERE rolname = 'remindme_runtime'");
  if (!role.rowCount) await client.query("CREATE ROLE remindme_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
  else if (role.rows[0].rolsuper || role.rows[0].rolcreaterole || role.rows[0].rolcreatedb || role.rows[0].rolbypassrls) throw new Error("Runtime role privileges exceed the contract");
  const directory = new URL("../db/migrations/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => /^\d{3}_[a-z_]+\.sql$/.test(name)).sort();
  const applied = (await client.query("SELECT name, checksum FROM remindme_admin.migrations")).rows;
  const messages = [];
  if (applied.some((entry) => !files.includes(entry.name))) throw new Error("Applied migration file missing");
  for (const name of files) {
    const sql = (await readFile(new URL(name, directory), "utf8")).replace(/\r\n?/g, "\n");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const previous = applied.find((entry) => entry.name === name);
    if (previous && previous.checksum !== checksum) throw new Error("Applied migration checksum changed");
    if (!previous) {
      await client.query(sql);
      await client.query("INSERT INTO remindme_admin.migrations(name, checksum) VALUES ($1, $2)", [name, checksum]);
      messages.push(`Aplicada: ${name}`);
    } else messages.push(`Sin cambios: ${name}`);
  }
  await client.query("COMMIT");
  messages.forEach((message) => console.log(message));
} catch (error) {
  if (client) await client.query("ROLLBACK").catch(() => {});
  console.error(`No se completaron las migraciones. Código: ${databaseErrorCode(error)}. Revisa configuración, privilegios y archivos aplicados.`);
  process.exitCode = 1;
} finally {
  if (client) await client.end();
}
