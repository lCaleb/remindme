"use client";
import { useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { useViewScroll } from "./use-view-scroll";
import { quietLink } from "./finance-workspace";
import { BackControl } from "@/components/ui/back-control";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { TextField } from "@/components/ui/text-field";
import { Summary } from "@/components/ui/summary";
import { Notice } from "@/components/ui/notice";
import { Modal } from "@/components/ui/modal";
import { correctPayment, correctionDefaults, planPaymentCorrection, type CorrectionPart, type PaymentCorrection } from "@/lib/payment-correction";
import { dateLabel, hasInterest } from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";

export function PaymentCorrectionForm({ paymentId, returnTo }: { paymentId: string; returnTo: string }) {
  const { state, update } = useDemo();
  const original = state.records.find(r => r.id === paymentId);
  const [id] = useState(() => crypto.randomUUID());
  const [form, change] = useDemoForm<PaymentCorrection>(`correction-${paymentId}`, { id, originalId: paymentId, reason: "", parts: original ? correctionDefaults(original) : [] });
  const [review, setReview] = useState<{ input: PaymentCorrection; revision: number; plan: ReturnType<typeof planPaymentCorrection> } | null>(null);
  const [editing, setEditing] = useState<{ index: number; part: CorrectionPart } | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useViewScroll(done ? "done" : review ? "review" : "edit");
  function patch(index: number, value: Partial<CorrectionPart>) { change({ parts: form.parts.map((p, i) => i === index ? { ...p, ...value } : p) }); }
  let preview: ReturnType<typeof planPaymentCorrection> | null = null;
  let previewError = "";
  if (!done) try { preview = planPaymentCorrection(state, form, state.revision); } catch (err) { previewError = (err as Error).message; }
  if (done) return <><h1 className="font-title text-title">Corrección confirmada.</h1><Notice title="Historial conservado" tone="success">Se aplicó la diferencia revisada. Los pagos posteriores y los saldos reales verificados se conservaron.</Notice><Link className={quietLink} href={returnTo}>Volver al historial →</Link></>;
  if (!original || original.status === "corrected" || !original.before || !original.originalDraft) return <><BackControl href={returnTo} label="Volver al historial" /><Notice title="Este pago no está disponible para corregir">Vuelve al historial y selecciona su registro activo.</Notice></>;
  return <>
    <BackControl {...(review ? { onBack: () => { setReview(null); setError(""); } } : { href: returnTo })} label={review ? "Volver a la corrección" : "Volver al historial"} />
    <h1 className="font-title text-title">Corregir un pago</h1>
    <p className="text-subtle">Pago del {dateLabel(original.date)}. Corrige lo que pagaste; calculamos el capital por ti.</p>
    {review ? <>
      <Summary label="Cambios por confirmar" items={[{ label: "Importe anterior", value: formatMoney(original.amountCents) }, { label: "Importe corregido", value: formatMoney(review.plan.record.amountCents) },
        { label: review.plan.account?.name ?? "Cuentas", value: review.plan.account ? `${formatMoney(review.plan.balanceBeforeCents)} → ${formatMoney(review.plan.balanceAfterCents)}` : "Sin afectar saldos" }]} />
      {review.plan.cashCut && <Notice title="Tu saldo real se conserva">Esta cuenta ya se actualizó después del pago. La corrección no vuelve a descontarlo ni devuelve dinero a ese saldo.</Notice>}
      {review.plan.changes.map(c => <section className="space-y-3" key={c.before.id}>
        <h2 className="font-medium">{c.before.name}</h2>
        <Breakdown part={c.application.breakdown} />
        <Summary label={`Resultado de ${c.before.name}`} items={[{ label: c.before.kind === "saving" ? "Acumulado" : "Capital pendiente", value: c.before.kind === "saving" ? `${formatMoney(c.before.accumulatedCents ?? 0)} → ${formatMoney(c.after.accumulatedCents ?? 0)}` : `${formatMoney(c.before.capitalCents)} → ${formatMoney(c.after.capitalCents)}` },
          { label: "Cuotas pendientes", value: `${formatMoney(c.before.installments.reduce((s, r) => s + r.remainingCents, 0))} → ${formatMoney(c.after.installments.reduce((s, r) => s + r.remainingCents, 0))}` },
          ...(hasInterest(c.before) ? [{ label: "Intereses pendientes estimados", value: `${formatMoney(c.before.unpaidInterestCents ?? 0)} → ${formatMoney(c.after.unpaidInterestCents ?? 0)}` }] : [])]} />
        {c.capitalCut && <Notice title="Capital verificado conservado">La deuda ya se verificó después del pago. Conservamos el capital actual, incluidos los movimientos posteriores a esa verificación.</Notice>}
      </section>)}
      <Notice title="Los movimientos posteriores se mantienen">No recalculamos los intereses de pagos posteriores ni cambiamos sus desgloses. Las estimaciones siguen siendo estimaciones. Las reservas y las condiciones actuales se conservan. Esto corrige tu registro; no realiza una transferencia bancaria.</Notice>
      {review.revision !== state.revision && <Notice title="Los datos cambiaron">Vuelve a la corrección y revisa otra vez.</Notice>}
      <Button disabled={review.revision !== state.revision} onClick={async () => { if (await update(current => correctPayment(current, review.input, review.revision))) setDone(true); }}>Confirmar corrección</Button>
    </> : <form className="space-y-6" onSubmit={e => { e.preventDefault(); try { const plan = planPaymentCorrection(state, form, state.revision); setReview({ input: structuredClone(form), revision: state.revision, plan }); setError(""); } catch (err) { setError((err as Error).message); } }}>
      {form.parts.map((part, i) => {
        const item = state.commitments.find(c => c.id === part.commitmentId);
        return <section className="space-y-3" key={part.commitmentId}>
          {form.parts.length > 1 && <h2 className="font-medium">{item?.name}</h2>}
          <MoneyInput label={form.parts.length > 1 ? `Importe real para ${item?.name}` : "¿Cuánto pagaste realmente?"} valueCents={part.amountCents} onValueChange={amountCents => patch(i, { amountCents })} />
          <Breakdown part={preview?.changes[i]?.application.breakdown} />
          {item && hasInterest(item) && part.mode !== "capital" && <Button variant="quiet" onClick={() => setEditing({ index: i, part: { ...part } })}><Pencil aria-hidden="true" className="size-4" />Editar intereses y cargos</Button>}
        </section>;
      })}
      <p className="text-caption text-subtle">La estimación usa la tasa y las condiciones guardadas para ese pago, con mes comercial de 30 días. Si conoces el desglose del banco, indica sus intereses y cargos; el capital se obtiene automáticamente.</p>
      <TextField label="Motivo (opcional)" maxLength={200} value={form.reason} onChange={e => change({ reason: e.target.value })} />
      {previewError && <Notice title="Antes de revisar">{previewError}{state.draft && <p><Link className={quietLink} href="/pagos">Ver el pago pendiente →</Link></p>}</Notice>}
      <Button type="submit" disabled={!preview}>Revisar corrección</Button>
    </form>}
    {error && <Notice title="Revisa la corrección" tone="error">{error}</Notice>}
    {editing && <Modal title="Intereses y cargos del pago" onClose={() => setEditing(null)}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); patch(editing.index, { ...editing.part, mode: "confirmed" }); setEditing(null); }}>
        <p>Escribe los importes que informa el banco. Restaremos intereses y cargos al total para calcular el capital.</p>
        <MoneyInput label="Intereses informados por el banco" valueCents={editing.part.interestCents} onValueChange={interestCents => setEditing({ ...editing, part: { ...editing.part, interestCents } })} />
        <MoneyInput label="Cargos informados por el banco" valueCents={editing.part.chargesCents} onValueChange={chargesCents => setEditing({ ...editing, part: { ...editing.part, chargesCents } })} />
        <div className="flex flex-wrap gap-3"><Button type="submit">Usar desglose del banco</Button><Button variant="quiet" onClick={() => { patch(editing.index, { mode: "historical" }); setEditing(null); }}>Usar estimación histórica</Button></div>
      </form>
    </Modal>}
  </>;
}

function Breakdown({ part }: { part?: { capitalCents: number | null; interestCents: number | null; chargesCents: number | null; estimated: boolean } }) {
  if (!part) return null;
  return <><p className="text-caption text-subtle">{part.estimated ? "Desglose estimado" : "Desglose informado"}</p><Summary label="Capital e intereses calculados" items={[{ label: "Capital", value: part.capitalCents === null ? "Por definir" : formatMoney(part.capitalCents) }, { label: "Intereses", value: part.interestCents === null ? "Desconocidos; verifica con el banco" : formatMoney(part.interestCents) }, { label: "Cargos", value: formatMoney(part.chargesCents ?? 0) }]} /></>;
}
