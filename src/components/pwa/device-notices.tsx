"use client";

import { useEffect, useState } from "react";
import { checkDevice, disableDevice, enableDevice, supported } from "@/lib/push-client";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";

export function DeviceNotices({userId}:{userId:string}) {
  const [info,setInfo] = useState<{enabled:boolean;publicKey:string|null}>();
  const [message,setMessage] = useState("Comprobando este dispositivo…");
  const [busy,setBusy] = useState(true);
  const [attempt,retry] = useState(0);
  const [error,setError] = useState(false);
  useEffect(() => {
    let disposed = false;
    async function refresh() {
      if (!supported()) {
        setMessage("En iPhone, abre Remindme en Safari, toca Compartir y elige Agregar a inicio. Entra desde el icono para activar los avisos. En otros dispositivos usa un navegador compatible con notificaciones.");
        return;
      }
      const data = await checkDevice(userId);
      if (disposed) return;
      if (Notification.permission === "denied") {
        setMessage("Los avisos están bloqueados. Permítelos en los ajustes de notificaciones del dispositivo o del navegador y vuelve aquí.");
        return;
      }
      if (!data.publicKey && !data.enabled) {
        setMessage("El servicio de avisos aún no está configurado. Puedes guardar tus preferencias.");
        return;
      }
      setInfo(data);
      setMessage(data.enabled ? "Avisos activos en este dispositivo." : "Actívalos aquí para recibirlos incluso con la app cerrada.");
    }
    refresh().catch(() => { if (!disposed) setError(true); }).finally(() => { if (!disposed) setBusy(false); });
    return () => { disposed=true; };
  },[attempt,userId]);

  async function toggle() {
    setBusy(true);
    try {
      if (info?.enabled) await disableDevice(userId);
      else if (info?.publicKey) await enableDevice(userId,info.publicKey);
      setInfo(undefined);
      setError(false);
      retry(n=>n+1);
    } catch { setError(true); setBusy(false); }
  }
  return <Panel variant="content" className="space-y-3">
    <h2 className="font-medium">En este dispositivo</h2>
    <p role="status">{error ? "No pudimos comprobar tus avisos. Revisa tu conexión e inténtalo de nuevo." : message}</p>
    <p className="text-caption text-subtle">El aviso oculta nombres e importes. Al cerrar sesión se desactiva en este dispositivo.</p>
    {(error || info) && <Button disabled={busy} variant={info?.enabled ? "secondary" : "primary"}
      onClick={error ? () => { setBusy(true); setError(false); setInfo(undefined); retry(n=>n+1); } : toggle}>
      {error ? "Reintentar" : info?.enabled ? "Desactivar avisos" : "Activar avisos"}
    </Button>}
  </Panel>;
}
