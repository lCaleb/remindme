"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { useDemoForm } from "@/components/finance/use-demo-form";
import { quietLink } from "@/components/finance/finance-workspace";
import { DeviceNotices } from "@/components/pwa/device-notices";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Notice } from "@/components/ui/notice";
import { saveSettings } from "@/lib/demo-operations";

export default function SettingsPage() {
  const { state, update, remote, userId } = useDemo();
  const [form, change] = useDemoForm("settings", state.settings);
  const [saved, setSaved] = useState(false);
  return (
    <>
      <Link href="/" className={quietLink}>
        ← Inicio
      </Link>
      <h1 className="font-title text-title">Avisos a tu ritmo.</h1>
      {remote && userId && <DeviceNotices userId={userId} />}
      <form
        className="space-y-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await update((current) => saveSettings(current, form))
          )
            setSaved(true);
        }}
      >
        <label className="flex min-h-control items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={form.dueEnabled}
            onChange={(e) => {
              change({ dueEnabled: e.target.checked });
              setSaved(false);
            }}
          />
          Avisos de vencimiento
        </label>
        <TextField
          label="Días antes del vencimiento"
          type="number"
          min={0}
          max={365}
          required
          value={form.dueDays}
          onChange={(e) => {
            change({ dueDays: Number(e.target.value) });
            setSaved(false);
          }}
        />
        <label className="flex min-h-control items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={form.inactivityEnabled}
            onChange={(e) => {
              change({ inactivityEnabled: e.target.checked });
              setSaved(false);
            }}
          />
          Avisos para retomar después de inactividad
        </label>
        <TextField
          label="Primer aviso de inactividad, en días"
          hint="Contamos desde la última vez que abriste tu cuenta en cualquier dispositivo. Por defecto, son 46 días."
          type="number"
          min={1}
          max={3650}
          required
          value={form.inactivityDays}
          onChange={(e) => {
            change({ inactivityDays: Number(e.target.value) });
            setSaved(false);
          }}
        />
        <TextField
          label="Repetir aviso de inactividad cada cuántos días"
          type="number"
          min={1}
          max={365}
          required
          value={form.repeatDays}
          onChange={(e) => {
            change({ repeatDays: Number(e.target.value) });
            setSaved(false);
          }}
        />
        <p className="text-caption text-subtle">
          Cada compromiso puede heredar estos ajustes, desactivar sus
          vencimientos o tener una anticipación propia.
        </p>
        <Button type="submit">Guardar ajustes</Button>
        {saved && (
          <Notice title="Preferencias guardadas" tone="success">
            {remote ? "Se guardaron en tu cuenta y estarán disponibles al iniciar sesión en otro dispositivo." : "Se conservarán en este navegador de pruebas."} No se envió ninguna notificación.
          </Notice>
        )}
      </form>
    </>
  );
}
