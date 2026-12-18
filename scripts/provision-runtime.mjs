import { readFile, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { connectionOptions, databaseErrorCode, loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";

loadLocalEnvironment();
let client;
try {
  if (process.env.DATABASE_URL) {
    client = new pg.Client(connectionOptions("DATABASE_URL"));
    await client.connect();
    const result = await client.query("SELECT current_user AS role");
    if (result.rows[0].role !== "remindme_runtime") throw new Error("Unexpected role");
    console.log("La conexión de ejecución existente funciona; no se cambia su contraseña.");
  } else {
    const options = connectionOptions("DATABASE_ADMIN_URL");
    client = new pg.Client(options);
    await client.connect();
    const role = (await client.query("SELECT rolcanlogin, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls FROM pg_roles WHERE rolname = 'remindme_runtime'")).rows[0];
    if (!role || role.rolcanlogin || role.rolsuper || role.rolcreaterole || role.rolcreatedb || role.rolbypassrls) throw new Error("Expected a new limited NOLOGIN role; existing login is preserved");
    const password = randomBytes(36).toString("base64url");
    const url = new URL(options.connectionString);
    url.username = "remindme_runtime";
    url.password = password;
    const env = await readFile(".env.local", "utf8");
    if (/^DATABASE_URL=.+/m.test(env)) throw new Error("Existing local URL preserved");
    await client.query("BEGIN");
    await client.query(`ALTER ROLE remindme_runtime LOGIN PASSWORD ${pg.escapeLiteral(password)}`);
    // Save before commit: if saving fails, role alteration rolls back.
    await writeFile(".env.local", env.replace(/^DATABASE_URL=.*\r?\n?/m, "").trimEnd() + `\nDATABASE_URL=${JSON.stringify(url.toString())}\n`, "utf8");
    await client.query("COMMIT");
    console.log("Rol limitado configurado. Conexión guardada en .env.local sin mostrar la contraseña.");
  }
} catch (error) {
  if (client) await client.query("ROLLBACK").catch(() => {});
  console.error(`No se configuró la conexión de ejecución. Código: ${databaseErrorCode(error)}. No se restablecen credenciales existentes.`);
  process.exitCode = 1;
} finally {
  if (client) await client.end();
}
