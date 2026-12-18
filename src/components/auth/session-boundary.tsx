"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { authClient, finishSignOut } from "@/lib/auth/client";
import { checkDevice } from "@/lib/push-client";
import { watchSession } from "@/lib/auth/session-monitor";
import { SessionVisibility } from "./session-visibility";
import { PENDING_SIGN_OUT, SESSION_ENDED_EVENT } from "@/lib/auth/session-policy";

export function SessionBoundary({ userId, children }: { userId: string; children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "ready" | "failed" | "offline">("checking");
  const [closing, setClosing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    const lock = () => setClosing(true);
    try { if (sessionStorage.getItem(PENDING_SIGN_OUT) === userId) queueMicrotask(lock); } catch { /* Storage is optional. */ }
    window.addEventListener(PENDING_SIGN_OUT, lock);
    const stop = watchSession({ userId, readSession: () => authClient.getSession({ query: { disableCookieCache: true }, fetchOptions: { signal: AbortSignal.timeout(15000) } }),
      onState: setStatus, onEnded: () => { window.dispatchEvent(new Event(SESSION_ENDED_EVENT)); window.location.replace("/auth/sign-in"); } });
    return () => { stop(); window.removeEventListener(PENDING_SIGN_OUT, lock); };
  }, [userId]);
  const visible = status === "ready" && !closing;
  useEffect(() => {
    if (visible) void checkDevice(userId).catch(() => { /* Ajustes permite reintentar. */ });
  }, [visible,userId]);
  return <>
    {closing ? <main className="mx-auto max-w-app space-y-4 px-screen py-12"><Notice title="Cierre de sesión pendiente">Tu vista está bloqueada. Cuando tengas conexión, completa el cierre de sesión.</Notice><Button disabled={retrying} onClick={async () => {
      setRetrying(true);
      try {
        const session = await authClient.getSession({ query: { disableCookieCache: true }, fetchOptions: { signal: AbortSignal.timeout(15000) } });
        if (session.error) throw new Error("Session unavailable");
        if (session.data?.user.id === userId) await finishSignOut(userId);
        else window.location.replace("/auth/sign-in");
      } catch { setRetrying(false); }
    }}>{retrying ? "Cerrando sesión…" : "Completar cierre de sesión"}</Button></main>
      : status === "failed" || status === "offline" ? <main className="mx-auto max-w-app space-y-4 px-screen py-12"><Notice title={status === "offline" ? "Sin conexión" : "No pudimos comprobar tu sesión"} tone="error">Revisa tu conexión. Si hay cambios sin guardar, mantén esta ventana abierta.</Notice><Button onClick={() => window.dispatchEvent(new Event("remindme.auth.check"))}>Volver a intentar</Button></main>
      : status === "checking" && <main className="mx-auto max-w-app space-y-4 px-screen py-12"><p role="status">Comprobando tu sesión…</p><Button variant="quiet" onClick={() => window.dispatchEvent(new Event("remindme.auth.check"))}>Volver a intentar</Button></main>}
    <SessionVisibility.Provider value={visible}><div hidden={!visible} inert={!visible}>{children}</div></SessionVisibility.Provider>
  </>;
}
