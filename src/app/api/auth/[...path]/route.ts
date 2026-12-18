import { authConfigured, getAuth, isDemoMode } from "@/lib/auth/server";
import { sameOriginMutation } from "@/lib/server/request-origin";

type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context) {
  if (isDemoMode() || !authConfigured()) {
    return Response.json({ error: "Autenticación no disponible." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!["GET", "HEAD"].includes(request.method)) {
    if (!sameOriginMutation(request)) return Response.json({ error: "Origen no permitido." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const method = request.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    const response = await getAuth().handler()[method](request, context);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return Response.json({ error: "No se pudo completar la autenticación. Inténtalo de nuevo." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
