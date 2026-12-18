import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Sprout } from "lucide-react";
import { APP_NAME } from "@/config/app";
import { Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { authConfigured, getVerifiedSession, isDemoMode } from "@/lib/auth/server";
import { safeReturnTo } from "@/lib/auth/navigation";
import { GardenArt } from "@/components/ui/garden-art";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ returnTo?: string; error?: string }> }) {
  await connection();
  const params = await searchParams;
  const returnTo = safeReturnTo(params.returnTo);
  if (isDemoMode()) redirect("/");
  let unavailable = !authConfigured();
  let signedIn = false;
  if (!unavailable) {
    try { signedIn = Boolean(await getVerifiedSession()); }
    catch { unavailable = true; }
  }
  if (signedIn) redirect(returnTo);
  return (
    <main className="min-h-svh bg-welcome-light">
      <div className="mx-auto flex min-h-svh w-full max-w-welcome flex-col px-screen py-8 sm:px-8 lg:px-12 lg:py-10">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 font-title text-desktop-title"><span className="rounded-action bg-secondary p-3"><Sprout className="size-6 text-brand" aria-hidden="true" /></span>{APP_NAME}</div>
          <p className="hidden text-caption text-subtle sm:block">Un paso a la vez.</p>
        </header>
        <div className="grid flex-1 items-center gap-8 py-8 sm:py-10 lg:grid-cols-2 lg:gap-16 lg:py-16">
          <section aria-labelledby="sign-in-title" className="min-w-0 space-y-6 motion-safe:animate-panel-enter">
            <p className="text-caption font-medium uppercase tracking-widest text-brand">Dale espacio a tus planes</p>
            <h1 id="sign-in-title" className="font-title text-welcome">Tu espacio,<br />{" "}<span className="text-brand">con calma.</span></h1>
            <p className="max-w-app font-subtitle text-subtitle text-subtle">Tu dinero y tus compromisos, en un lugar que se siente tuyo. Empieza por lo de hoy; lo demás, paso a paso.</p>
            <GardenArt className="hidden w-full max-w-app text-brand lg:block" />
          </section>
          <div className="mx-auto w-full max-w-app space-y-5 lg:justify-self-end">
            <Panel className="space-y-6 border border-line shadow-ambient sm:p-8" aria-labelledby="welcome-title">
              <div className="flex items-center gap-3 text-brand"><Sprout className="size-5" aria-hidden="true" /><span className="text-caption">Un nuevo comienzo, a tu ritmo.</span></div>
              <div className="space-y-3">
                <h2 id="welcome-title" className="font-title text-desktop-title sm:text-title">Bienvenido a {APP_NAME}.</h2>
                <p className="text-subtle">Un solo acceso para empezar a poner tus planes en orden.</p>
              </div>
              {unavailable ? <Notice title="El acceso no está disponible" tone="error">No pudimos preparar el inicio de sesión. Recarga esta página dentro de un momento.</Notice> : <GoogleSignIn returnTo={returnTo} initialError={Boolean(params.error)} authOrigin={new URL(process.env.NEON_AUTH_BASE_URL!).origin} />}
            </Panel>
          </div>
        </div>
        <footer className="flex flex-wrap justify-between gap-3 border-t border-line pt-5 text-caption text-subtle"><p>{APP_NAME}</p><p>Menos ruido. Más claridad.</p></footer>
      </div>
    </main>
  );
}
