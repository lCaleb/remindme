import { FinanceError } from "./finance-error";
import { sameOriginMutation } from "./request-origin";
import { DependencyFailure } from "./dependency-failure";

export const privateHeaders = { "Cache-Control": "private, no-store" };
export function financeFailure(error: unknown) {
  if (error instanceof FinanceError) return Response.json({ error: error.message, code: error.code }, { status: error.status, headers: privateHeaders });
  const reference = crypto.randomUUID();
  console.error(JSON.stringify({ event: "finance_unavailable", reference,
    stage: error instanceof DependencyFailure ? error.stage : "finance_response",
    code: error instanceof DependencyFailure ? error.code : "UNAVAILABLE" }));
  return Response.json({ error: "No pudimos completar la operación. Tus datos confirmados se conservan.", code: "UNAVAILABLE", reference }, { status: 503, headers: { ...privateHeaders, "X-Request-ID": reference } });
}
export async function financeBody(request: Request, max = 524288): Promise<unknown> {
  if (!sameOriginMutation(request)) throw new FinanceError(403,"ORIGIN_NOT_ALLOWED","Origen no permitido.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new FinanceError(415,"JSON_REQUIRED","Envía los datos en formato JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new FinanceError(422,"INVALID_BODY","Faltan los datos.");
  let size = 0;
  const parts: Uint8Array[] = [];
  try {
    while (true) {
      const { done,value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); throw new FinanceError(413,"BODY_TOO_LARGE","Los datos enviados son demasiado grandes."); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(parts))); }
  catch { throw new FinanceError(422,"INVALID_JSON","Revisa los datos enviados."); }
}
