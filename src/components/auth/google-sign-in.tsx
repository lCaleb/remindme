"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";
import { safeReturnTo } from "@/lib/auth/navigation";

export function GoogleSignIn({ returnTo, initialError, authOrigin }: { returnTo: string; initialError: boolean; authOrigin: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function signIn() {
    setBusy(true);
    setError(false);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        disableRedirect: true,
        callbackURL: new URL(safeReturnTo(returnTo), window.location.origin).href,
        errorCallbackURL: new URL("/auth/sign-in?error=oauth", window.location.origin).href,
      });
      if (result.error || !result.data?.url) throw new Error("No redirect");
      const providerUrl = new URL(result.data.url);
      if (providerUrl.protocol !== "https:" || ![authOrigin, "https://accounts.google.com"].includes(providerUrl.origin)) throw new Error("Unexpected provider");
      window.location.assign(providerUrl.href);
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      {error && <Notice title="No pudimos iniciar sesión" tone="error">Vuelve a intentarlo. Si Google indica que la app está en pruebas, tu cuenta debe estar en la lista de usuarios de prueba.</Notice>}
      <Button variant="google" onClick={signIn} disabled={busy} className="w-full gap-3">
        <Image src="/brand/google-g.png" width={20} height={20} alt="" aria-hidden="true" className="size-5 object-contain" />
        {busy ? "Abriendo Google…" : "Continuar con Google"}
      </Button>
      <p className="text-center text-caption text-subtle" aria-live="polite">{busy ? "Te llevamos a Google para que elijas tu cuenta." : "¿Es tu primera vez? Tu acceso se crea al continuar."}</p>
    </div>
  );
}
