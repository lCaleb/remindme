import { financeOwner, withUserTransaction } from "@/lib/server/database";
import { ensureWorkspace, executeAccountCommand, readAccounts } from "@/lib/server/accounts";
import { FinanceError } from "@/lib/server/finance-error";
import { sameOriginMutation } from "@/lib/server/request-origin";

const headers = { "Cache-Control": "private, no-store" };
function failure(error: unknown) {
  if (error instanceof FinanceError) return Response.json({ error: error.message, code: error.code }, { status: error.status, headers });
  return Response.json({ error: "No se pudo guardar o consultar la cuenta. Inténtalo de nuevo.", code: "UNAVAILABLE" }, { status: 503, headers });
}

export async function GET() {
  try {
    const owner = await financeOwner();
    const data = await withUserTransaction(owner, async (client) => { await ensureWorkspace(client, owner); return readAccounts(client, owner); });
    return Response.json(data, { headers });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const owner = await financeOwner();
    if (!sameOriginMutation(request)) throw new FinanceError(403, "ORIGIN_NOT_ALLOWED", "Origen no permitido.");
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new FinanceError(415, "JSON_REQUIRED", "Envía los datos en formato JSON.");
    const reader = request.body?.getReader();
    if (!reader) throw new FinanceError(422, "INVALID_BODY", "Faltan los datos de la cuenta.");
    let size = 0;
    const parts: Uint8Array[] = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) { await reader.cancel(); throw new FinanceError(413, "BODY_TOO_LARGE", "Los datos enviados son demasiado grandes."); }
        parts.push(value);
      }
    } finally { reader.releaseLock(); }
    let command: unknown;
    try { command = JSON.parse(Buffer.concat(parts).toString("utf8")); }
    catch { throw new FinanceError(422, "INVALID_JSON", "Revisa los datos de la cuenta."); }
    const result = await withUserTransaction(owner, (client) => executeAccountCommand(client, owner, command));
    return Response.json(result, { headers });
  } catch (error) { return failure(error); }
}
