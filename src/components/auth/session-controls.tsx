"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { finishSignOut } from "@/lib/auth/client";
import { PENDING_SIGN_OUT } from "@/lib/auth/session-policy";

export function SessionControls({ userId, name, email, image }: { userId: string; name: string; email?: string; image?: string | null }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false; };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape" && menu.current?.open) { menu.current.open = false; menu.current.querySelector("summary")?.focus({ preventScroll:true }); } };
    document.addEventListener("pointerdown",outside); document.addEventListener("keydown",escape);
    return () => { document.removeEventListener("pointerdown",outside); document.removeEventListener("keydown",escape); };
  },[]);
  let photo: string | undefined;
  try { const url = new URL(image ?? ""); if (url.protocol === "https:" && url.hostname.endsWith(".googleusercontent.com")) photo=url.href; } catch { /* Usar inicial. */ }
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await finishSignOut(userId);
    } catch {
      try { sessionStorage.setItem(PENDING_SIGN_OUT, userId); } catch { /* Storage is optional. */ }
      window.dispatchEvent(new Event(PENDING_SIGN_OUT));
      setBusy(false);
    }
  }
  return (
    <details ref={menu} className="relative">
      <summary aria-label={`Tu cuenta: ${name}`} className="flex min-h-control cursor-pointer list-none items-center gap-2 rounded-action border border-line px-2 py-1 text-content [&::-webkit-details-marker]:hidden">
        {photo ? <Image unoptimized src={photo} width={36} height={36} alt="" referrerPolicy="no-referrer" className="size-9 rounded-full object-cover" /> : <span className="flex size-9 items-center justify-center rounded-full bg-secondary font-medium text-brand" aria-hidden="true">{Array.from(name.trim())[0]?.toUpperCase() || "?"}</span>}
        <span className="hidden max-w-40 truncate text-body sm:inline">{name}</span><ChevronDown className="size-4 text-subtle" aria-hidden="true" />
      </summary>
      <div className="absolute right-0 top-full z-50 mt-3 w-account-menu space-y-3 rounded-field border border-line bg-panel-soft p-4 shadow-ambient">
        <p className="break-words font-medium">{name}</p>{email && <p className="break-all text-caption text-subtle">{email}</p>}
        <Link href="/ajustes" className="inline-flex min-h-control w-full items-center gap-2 text-brand" onClick={() => { if (menu.current) menu.current.open = false; }}>Ajustes</Link>
        <div className="border-t border-line pt-2"><Button variant="quiet" onClick={signOut} disabled={busy} className="w-full justify-start"><LogOut className="size-4" aria-hidden="true" />{busy ? "Cerrando sesión…" : "Cerrar sesión"}</Button></div>
      </div>
    </details>
  );
}
