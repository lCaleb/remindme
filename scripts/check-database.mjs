import pg from "pg";
import { connectionOptions, loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";

loadLocalEnvironment();

async function checkDatabase() {
  const client = new pg.Client(connectionOptions("DATABASE_ADMIN_URL"));
  try {
    await client.connect();
    await client.query("BEGIN READ ONLY");
    const { rows: [database] } = await client.query(`
      SELECT current_database() AS database,
             current_setting('server_version') AS version,
             current_setting('transaction_read_only') AS read_only,
             (SELECT count(*)::int FROM information_schema.tables
               WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
             (SELECT count(*)::int FROM information_schema.tables
               WHERE table_schema = 'remindme' AND table_type = 'BASE TABLE') AS finance_tables
    `);
    // Neon termina TLS en su proxy; pg_stat_ssl no refleja el transporte del cliente.
    const tls = client.connection.stream.encrypted === true && client.connection.stream.authorized === true;
    if (database.database !== "remindme" || database.read_only !== "on" || !tls) {
      throw new Error("La base o el transporte no coincide con la configuración esperada.");
    }
    await client.query("ROLLBACK");
    console.log(JSON.stringify({ connected: true, ...database, tls, readOnlyCheck: true }, null, 2));
  } finally {
    await client.end();
  }
}

try {
  await checkDatabase();
} catch (error) {
  // No imprimir errores del driver: pueden contener datos de la conexión.
  const code = typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code)
    ? ` Código: ${error.code}.` : "";
  console.error(`No se pudo verificar PostgreSQL.${code} Revisa .env.local y la disponibilidad de Neon.`);
  process.exitCode = 1;
}
