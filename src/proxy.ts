import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, getAuth, isDemoMode } from "@/lib/auth/server";

export async function proxy(request: NextRequest) {
  if (["/sin-conexion", "/manifest.webmanifest", "/sw.js", "/pwa/apple-touch-icon.png",
    "/pwa/icon-192.png", "/pwa/icon-512.png", "/pwa/icon-maskable.png"].includes(request.nextUrl.pathname))
    return NextResponse.next();
  if (isDemoMode()) return NextResponse.next();
  if (!authConfigured()) {
    if (request.nextUrl.pathname === "/auth/sign-in") return NextResponse.next();
    return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  }
  const returnTo = request.nextUrl.pathname + request.nextUrl.search;
  return getAuth().middleware({
    loginUrl: `/auth/sign-in?returnTo=${encodeURIComponent(returnTo)}`,
    publicRoutes: ["/auth/sign-in", "/componentes"],
  })(request);
}

export const config = {
  matcher: ["/((?!api/|brand/|_next/static|_next/image|favicon.ico).*)"],
};
