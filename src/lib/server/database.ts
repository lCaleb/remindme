import "server-only";
import pg, { type PoolClient } from "pg";
import { getVerifiedSession, isDemoMode } from "@/lib/auth/server";
import { connectionOptions } from "./connection-options.mjs";
import { FinanceError } from "./finance-error";
import { DependencyFailure } from "./dependency-failure";
import { matchesSessionUser, SESSION_USER_HEADER } from "../auth/session-policy";

let pool: pg.Pool | undefined;
export async function financeOwner(request?: Request) {
  if (isDemoMode()) throw new FinanceError(503, "DEMO_MODE", "Los datos de demostración no se guardan en el servidor.");
  const session = await getVerifiedSession();
  if (!session) throw new FinanceError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  if (request && !matchesSessionUser(session.user.id, request.headers.get(SESSION_USER_HEADER), request.method === "POST"))
    throw new FinanceError(401, "SESSION_CHANGED", "La cuenta de esta pestaña cambió. Vuelve a entrar antes de guardar.");
  return session.user.id;
}

export async function withUserTransaction<T>(ownerId: string, action: (client: PoolClient) => Promise<T>): Promise<T> {
  if (!pool) {
    pool = new pg.Pool({ ...connectionOptions("DATABASE_URL"), max: 3, idleTimeoutMillis: 30000 });
    pool.on("error", () => console.error("Se cerró una conexión inactiva de PostgreSQL."));
  }
  let client: PoolClient;
  try { client = await pool.connect(); }
  catch (error) { throw new DependencyFailure("database_connect", error); }
  let broken = false;
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL statement_timeout = '10s'");
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query("SELECT set_config('app.user_id', $1, true)", [ownerId]);
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { broken = true; }
    if (error instanceof FinanceError) throw error;
    throw new DependencyFailure("database_transaction", error);
  } finally { client.release(broken); }
}
