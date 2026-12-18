"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { useViewScroll } from "./use-view-scroll";
import { Button } from "@/components/ui/button";
import { BackControl } from "@/components/ui/back-control";
import { MoneyInput } from "@/components/ui/money-input";
import { TextField } from "@/components/ui/text-field";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import { dateLabel, localToday, type Draft } from "@/lib/demo-finance";
import { recordPaymentNote } from "@/lib/historical-payment-note";
import { formatMoney } from "@/lib/money";
import { quietLink } from "./finance-workspace";

export function HistoricalPaymentNote({ draft, onBack }: { draft: Draft; onBack: () => void }) {
  const { state, update } = useDemo();
  const [id] = useState(() => crypto.randomUUID());
  const [form, change] = useDemoForm(`payment-note-${draft.commitmentId}`, { id, date: draft.date, amountCents: null as number | null, note: "", alreadyIncluded: false });
  const input = { ...form, commitmentId: draft.commitmentId, draftId: draft.id };
  const [review, setReview] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useViewScroll(done ? "done" : review === null ? "edit" : "review");
  const commitment = state.commitments.find(c => c.id === draft.commitmentId);
  if (done) return <><h1 className="font-title text-title">Antecedente guardado.</h1><Notice title="Tus saldos se conservaron" tone="success">Solo añadimos el pago anterior al historial. No cambiaron cuentas, deuda, cuotas ni reservas.</Notice><Link className={quietLink} href={`/compromisos/${draft.commitmentId}`}>Ver historial del compromiso →</Link></>;
  return <>
    <BackControl label={review === null ? "Volver a los datos del pago" : "Volver al antecedente"} onBack={review === null ? onBack : () => setReview(null)} />
    <h1 className="font-title text-title">Este pago ya está incluido.</h1>
    <p className="text-subtle">Añádelo como antecedente de {commitment?.name}. No se calcularán intereses con la tasa actual ni se marcarán cuotas como cubiertas por suponerlo.</p>
    {review === null ? <form className="space-y-4" onSubmit={e => { e.preventDefault(); try { recordPaymentNote(state, input, state.revision); setReview(state.revision); setError(""); } catch (err) { setError((err as Error).message); } }}>
      <MoneyInput label="Importe del pago anterior" valueCents={form.amountCents} onValueChange={amountCents => change({ amountCents })} />
      <TextField label="Fecha del pago anterior" type="date" max={localToday()} value={form.date} required onChange={e => change({ date: e.target.value })} />
      <TextField label="Nota del antecedente (opcional)" maxLength={200} value={form.note} onChange={e => change({ note: e.target.value })} />
      <label className="flex min-h-control items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand" checked={form.alreadyIncluded} onChange={e => change({ alreadyIncluded: e.target.checked })} /><span>Confirmo que los saldos que llevo en Remindme ya reflejan este pago. Solo quiero añadirlo al historial.</span></label>
      <Notice title="Si aún falta descontarlo de una cuenta">Vuelve a Mi dinero y registra esa salida. Este antecedente no mueve dinero ni se suma al capital o intereses abonados con desglose.</Notice>
      <Button type="submit" disabled={!form.amountCents || !form.alreadyIncluded}>Revisar antecedente</Button>
    </form> : <>
      <Summary label="Antecedente por guardar" items={[{ label: "Compromiso", value: commitment?.name }, { label: "Fecha", value: dateLabel(form.date) }, { label: "Importe", value: formatMoney(form.amountCents ?? 0) }, { label: "Cuentas", value: "Se conservan" }, { label: "Deuda, cuotas y reservas", value: "Se conservan" }, { label: "Capital e intereses del pago", value: "Sin desglose informado" }]} />
      <Button disabled={review !== state.revision} onClick={async () => { if (await update(current => recordPaymentNote(current, input, review))) setDone(true); }}>Guardar solo en el historial</Button>
      {review !== state.revision && <Notice title="Los datos cambiaron">Vuelve al antecedente y revisa otra vez.</Notice>}
    </>}
    {error && <Notice title="Revisa el antecedente" tone="error">{error}</Notice>}
  </>;
}
