"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprout } from "lucide-react";
import { APP_NAME } from "@/config/app";
import { AppWorkspace } from "@/components/ui/app-workspace";
import { FloatingNavigation } from "@/components/ui/floating-navigation";
import { Notice } from "@/components/ui/notice";
import { useDemo } from "./demo-provider";
import type { ReactNode } from "react";
import { useViewScroll } from "./use-view-scroll";
import { Button } from "@/components/ui/button";
import { ContextHelp } from "./context-help";

export const actionLink =
  "inline-flex min-h-control items-center justify-center gap-2 rounded-action bg-brand px-4 py-3 font-medium text-on-brand hover:opacity-90";
export const quietLink =
  "inline-flex min-h-control items-center gap-2 text-brand underline underline-offset-4";
export function FinanceWorkspace({ children, sessionControls }: { children: ReactNode; sessionControls?: ReactNode }) {
  const pathname = usePathname();
  const { ready, blocked, error, pending, saving, remote, uncertain, draftStatus, retryDraft } = useDemo();
  useViewScroll(pathname, ready);
  const current = pathname.startsWith("/mi-dinero")
    ? "money"
    : pathname === "/"
      ? "home"
      : "commitments";
  const title = pathname === "/ajustes" ? "Tus ajustes" : pathname === "/calendario" ? "Tu calendario" : pathname.startsWith("/pagos")
    ? "Registrar un pago"
    : current === "home"
      ? "Hoy, con calma."
      : current === "money"
        ? "Mi dinero"
        : "Tus compromisos";
  return (
    <AppWorkspace
      header={
        <>
          <div className="flex w-full items-center justify-between gap-4 lg:contents"><Link
            href="/"
            className="flex min-h-control items-center gap-3 font-title font-medium lg:w-sidebar lg:shrink-0 lg:text-subtitle"
          >
            <Sprout aria-hidden="true" className="size-6 text-brand" />
            {APP_NAME}
          </Link>
          {sessionControls && <div className="lg:order-last lg:ml-auto">{sessionControls}</div>}</div>
          <div className="space-y-1">
            <p className="font-title text-desktop-title">{title}</p>
            <p className="text-caption text-subtle">
              {pending ? "Guardando…" : saving ? "Guardando borrador…" : draftStatus === "unsaved" ? "Cambios sin guardar" : draftStatus === "saved" ? "Borrador guardado" : remote ? "Tu dinero y tus compromisos, en un solo lugar." : "Entorno de pruebas"}
            </p>
          </div>
          <ContextHelp />
        </>
      }
      navigation={<FloatingNavigation current={current} desktopSidebar />}
      primary={
        !ready ? (
          <p role="status">Preparando tu espacio…</p>
        ) : blocked ? (
          <Notice title="No pudimos abrir tu espacio" tone="error"><p>{error}</p><Button onClick={() => window.location.reload()}>Volver a intentar</Button></Notice>
        ) : (
          <>
            {error && (
              <Notice title={uncertain ? "Guardado sin confirmar" : "No pudimos completar el cambio"} tone="error">
                <p>{error}</p>{remote && draftStatus !== "unsaved" && <Button variant="quiet" onClick={() => window.location.reload()}>Recargar y revisar</Button>}
              </Notice>
            )}
            {draftStatus === "unsaved" && !saving && !pending && retryDraft && (
              <Button variant="quiet" onClick={retryDraft}>Reintentar guardado del borrador</Button>
            )}
            <div className="space-y-6" aria-busy={pending} inert={pending || undefined}>{children}</div>
          </>
        )
      }
      footer={<p>{APP_NAME}</p>}
    />
  );
}
