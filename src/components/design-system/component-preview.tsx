"use client";

import { useState } from "react";
import { Sprout } from "lucide-react";
import { APP_NAME } from "@/config/app";
import { formatMoney } from "@/lib/money";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { SourceSelect } from "@/components/ui/source-select";
import { DueItem } from "@/components/ui/due-item";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import { AppWorkspace } from "@/components/ui/app-workspace";
import { FloatingNavigation } from "@/components/ui/floating-navigation";

const sources = [
  { id: "bank", name: "Bancolombia", balanceCents: 170000000 },
  { id: "cash", name: "Efectivo", balanceCents: 20000000 },
];

export function ComponentPreview() {
  const [amount, setAmount] = useState<number | null>(50000000);
  const [source, setSource] = useState("bank");
  const [current, setCurrent] = useState<"home" | "commitments" | "money">("home");
  const [confirmed, setConfirmed] = useState(false);
  const [fieldVersion, setFieldVersion] = useState(0);
  const selected = sources.find((item) => item.id === source);
  const insufficient = selected !== undefined && amount !== null && amount > selected.balanceCents;
  return (
    <AppWorkspace
      header={<>
        <p className="flex items-center gap-3 font-title font-medium lg:w-sidebar lg:shrink-0 lg:text-subtitle"><Sprout aria-hidden="true" className="hidden size-6 text-brand lg:block" />{APP_NAME}</p>
        <div className="space-y-2"><h1 className="font-title text-title lg:text-desktop-title">Nuestro lenguaje visual.</h1>
        <p className="text-subtle lg:text-caption">Muestra de componentes · datos ficticios · no registra pagos reales.</p></div>
      </>}
      navigation={<FloatingNavigation current={current} onSelect={setCurrent} desktopSidebar />}
      status={<p>Sección seleccionada en la muestra: {current === "home" ? "Inicio" : current === "money" ? "Mi dinero" : "Compromisos"}.</p>}
      primary={<>
          <Panel aria-labelledby="identity-title">
            <Sprout aria-hidden="true" className="absolute right-5 top-5 size-5 text-brand opacity-50" />
            <h2 id="identity-title" className="max-w-60 pr-7 font-title text-title">Un paso a la vez.</h2>
            <p className="mt-4 font-subtitle text-subtitle text-subtle">Tu dinero y tus próximos pagos, en un solo lugar.</p>
            <p className="mt-6 text-caption uppercase tracking-widest text-subtle">Saldo registrado</p>
            <p className="font-amount text-amount tabular-nums">{formatMoney(190000000)}</p>
            <p className="text-caption text-subtle">Bancolombia + efectivo · ejemplo</p>
            <div className="mt-4"><Summary layout="columns" label="Resumen del panel" items={[{ label: "Próximos dos aportes", value: formatMoney(70000000) }, { label: "Después de esos aportes", value: formatMoney(120000000) }]} /></div>
          </Panel>
          <div><h2 className="font-subtitle text-subtitle font-medium">Cuotas</h2><DueItem name="Cadena grande" dateLabel="5 de diciembre" date="2026-12-05" description="Sin intereses" amountCents={50000000} onPay={() => { setAmount(50000000); setConfirmed(false); setFieldVersion((value) => value + 1); }} /></div>
      </>}
      secondaryLabelledBy="payment-title"
      secondary={<>
          <h2 id="payment-title" className="font-subtitle text-subtitle font-medium">Campos y acciones</h2>
          <MoneyInput key={fieldVersion} label="¿Cuánto pagaste?" valueCents={amount} suggestedCents={50000000} onValueChange={(value) => { setAmount(value); setConfirmed(false); }} hint="Si vacías el campo y sales, vuelve la cuota sugerida. Puedes usar centavos." />
          <SourceSelect sources={sources} value={source} onValueChange={(value) => { setSource(value); setConfirmed(false); }} />
          <Summary label="Vista previa del importe" items={[{ label: "Importe válido", value: amount === null ? "Pendiente" : formatMoney(amount) }, { label: "Origen", value: selected?.name ?? "Sin afectar saldos" }]} />
          {insufficient && <Notice title="Tu saldo registrado no alcanza" tone="warning">En el flujo de pago podrás actualizarlo o continuar dejándolo en cero. Esta muestra no modifica saldos.</Notice>}
          {!selected && <Notice title="Solo registrar el pago">Tus cuentas no cambiarían.</Notice>}
          <div className="flex flex-wrap gap-3"><Button disabled={amount === null || amount === 0} onClick={() => setConfirmed(true)}>Probar confirmación</Button><Button variant="secondary" onClick={() => { setAmount(50000000); setConfirmed(false); setFieldVersion((value) => value + 1); }}>Restaurar ejemplo</Button><Button variant="quiet" disabled>Acción deshabilitada</Button></div>
          {confirmed && <div className="motion-safe:animate-confirm-enter"><Notice title="Así se siente una confirmación" tone="success">Ejemplo revisado. No se guardó ningún pago.</Notice></div>}
          <Notice title="Puedes retomar cuando quieras">Los avisos acompañan, sin juzgar tu saldo ni tus deudas.</Notice>
          <Notice title="Ejemplo de un error" tone="error">Un mensaje explica qué corregir y conserva lo que escribiste.</Notice>
      </>}
    />
  );
}
