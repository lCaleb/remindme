import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { DependencyFailure } from "@/lib/server/dependency-failure";

// El modo demo es explícito y no ofrece persistencia financiera en servidor.
export function isDemoMode() {
  return process.env.REMINDME_MODE === "demo";
}

export function authConfigured() {
  return Boolean(process.env.NEON_AUTH_BASE_URL && (process.env.NEON_AUTH_COOKIE_SECRET?.length ?? 0) >= 32);
}

let instance: ReturnType<typeof createNeonAuth> | undefined;
export function getAuth() {
  if (!authConfigured()) throw new Error("La autenticación no está configurada.");
  return instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET!, sameSite: "lax", sessionDataTtl: 60 },
    logLevel: "silent",
  });
}

export async function getVerifiedSession() {
  if (!authConfigured()) return null;
  try {
    const { data, error } = await getAuth().getSession({ query: { disableCookieCache: "true" } });
    if (error) throw new DependencyFailure("session", error);
    return data?.user && data.session ? data : null;
  } catch (error) {
    if (error instanceof DependencyFailure) throw error;
    throw new DependencyFailure("session", error);
  }
}
