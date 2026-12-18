"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "./demo-provider";
import { useDemoForm } from "./use-demo-form";
import { useViewScroll } from "./use-view-scroll";
import { actionLink, quietLink } from "./finance-workspace";
import { BackControl } from "@/components/ui/back-control";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MoneyInput } from "@/components/ui/money-input";
import { SelectField } from "@/components/ui/select-field";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import { SourceSelect } from "@/components/ui/source-select";
import { dateLabel, localToday } from "@/lib/demo-finance";
import { recordMovement, type MoneyOperation } from "@/lib/demo-operations";
import { formatMoney } from "@/lib/money";
import { latestAccountAdjustment } from "@/lib/balance-reconciliation";

export function MovementForm({
  kind = "income",
  commitmentId = "",
  paymentId = "",
}: {
  kind?: MoneyOperation["kind"];
  commitmentId?: string;
  paymentId?: string;
}) {
  const { state, update } = useDemo();
  const [id] = useState(() => crypto.randomUUID());
  const linkedPayment = state.records.find(r => r.id === paymentId && r.kind === "payment" && r.status !== "corrected" && r.accountId === "none");
  const [form, change] = useDemoForm(paymentId ? `payment-expense-${paymentId}` : "movement", {
    paymentId,
    id,
    kind,
    accountId: state.accounts[0]?.id ?? "",
    targetId: state.accounts[1]?.id ?? "",
    commitmentId,
    amountCents: (linkedPayment?.amountCents ?? null) as number | null,
    category: state.categories[0] ?? "",
    date: linkedPayment?.date ?? localToday(),
    note: "",
    allowZero: false,
    includedInAdjustmentId: "",
    targetIncludedInAdjustmentId: "",
  });
  const [review, setReview] = useState(false);
  const [revision, setRevision] = useState(-1);
  const [error, setError] = useState("");
  const [done, setDone] = useState<MoneyOperation | null>(null);
  useViewScroll(done ? "done" : review ? "review" : "edit");
  const operation: MoneyOperation = {
    ...form,
    amountCents: form.amountCents ?? 0,
  };
  const account = state.accounts.find((a) => a.id === form.accountId);
  const credit = form.kind === "income" || form.kind === "disbursement";
  const latestAdjustment = latestAccountAdjustment(state, form.accountId);
  const canInclude = ["income", "expense", "transfer"].includes(form.kind) && latestAdjustment && form.date <= latestAdjustment.date;
  const target = state.accounts.find(a => a.id === form.targetId);
  const targetAdjustment = latestAccountAdjustment(state, form.targetId);
  const canIncludeTarget = form.kind === "transfer" && targetAdjustment && form.date <= targetAdjustment.date;
  if (paymentId && !linkedPayment) return <><BackControl href="/mi-dinero" label="Volver a Mi dinero" /><Notice title="Ese pago no está disponible para asociar una salida">Consulta su registro actual en el historial.</Notice></>;
  if (!state.accounts.length) return <><BackControl href="/mi-dinero" label="Volver a Mi dinero" /><Notice title="Primero añade una cuenta">Puede ser una cuenta bancaria, una billetera o efectivo.</Notice><Link href="/mi-dinero/cuentas?crear=1" className={actionLink}>Añadir cuenta</Link></>;
  const included = !!form.includedInAdjustmentId;
  const shortage =
    account && !credit && !included
      ? Math.max(0, operation.amountCents - account.balanceCents)
      : 0;
  const title =
    form.kind === "income"
      ? "Recibí dinero"
      : form.kind === "expense"
        ? "Registrar salida"
        : form.kind === "transfer"
          ? "Entre mis cuentas"
          : "Dinero recibido del compromiso";
  if (done)
    return (
      <>
        <BackControl href="/mi-dinero" label="Volver a Mi dinero" />
        <h1 className="font-title text-title">Movimiento registrado.</h1>
        <Notice
        title={done.includedInAdjustmentId || done.targetIncludedInAdjustmentId ? "Movimiento añadido al historial" : "Tus saldos ya están actualizados"}
          tone="success"
        >
          {formatMoney(done.amountCents)} · {done.date}
          {done.includedInAdjustmentId && <p>El saldo de origen ya lo incluía y se conservó.</p>}
          {done.targetIncludedInAdjustmentId && <p>El saldo de destino ya lo incluía y se conservó.</p>}
        </Notice>
        {done.kind === "income" && !done.includedInAdjustmentId && (
          <>
            <p>Puedes repartirlo ahora o dejarlo en la cuenta.</p>
            <Link
              href={`/reservas?cuenta=${done.accountId}`}
              className={actionLink}
            >
              Reservar para compromisos
            </Link>
            <Link
              href={`/pagos?origen=${done.accountId}&volver=dinero`}
              className={quietLink}
            >
              Registrar pagos y repartir →
            </Link>
          </>
        )}
      </>
    );
  return (
    <>
      {review ? (
        <BackControl
          label="Volver a los datos"
          onBack={() => setReview(false)}
        />
      ) : (
        <BackControl href="/mi-dinero" label="Volver a Mi dinero" />
      )}
      <h1 className="font-title text-title">
        {review ? "Revisa el movimiento." : title}
      </h1>
      {linkedPayment && <Notice title="Solo se asociará la salida de dinero">Pago de {linkedPayment.commitment} del {dateLabel(linkedPayment.date)} por {formatMoney(linkedPayment.amountCents)}. La deuda y las cuotas ya recibieron ese pago: no se aplicará otra vez.</Notice>}
      {!review ? (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              recordMovement(state, operation);
              setError("");
              setRevision(state.revision);
              setReview(true);
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          <SelectField
            disabled={!!paymentId}
            label="Tipo de movimiento"
            value={form.kind}
            onValueChange={(value) =>
              change({
                kind: value as MoneyOperation["kind"],
                allowZero: false,
                includedInAdjustmentId: "",
              })
            }
            options={[
              { value: "income", label: "Recibí dinero · se suma al saldo" },
              { value: "expense", label: "Registrar salida · se descuenta" },
              { value: "transfer", label: "Transferir entre mis cuentas" },
              {
                value: "disbursement",
                label: "Recibí dinero de un compromiso",
              },
            ]}
          />
          <MoneyInput
            disabled={!!paymentId}
            label="Importe del movimiento"
            valueCents={form.amountCents}
            onValueChange={(cents) =>
              change({ amountCents: cents, allowZero: false, includedInAdjustmentId: "", targetIncludedInAdjustmentId: "" })
            }
          />
          <SourceSelect
            label={credit ? "¿Dónde lo recibiste?" : "Cuenta de origen"}
            allowWithoutSource={false}
            sources={state.accounts}
            value={form.accountId}
            onValueChange={(accountId) =>
              change({ accountId, allowZero: false, includedInAdjustmentId: "", targetIncludedInAdjustmentId: "" })
            }
          />
          {form.kind === "transfer" && (
            <SourceSelect
              label="Cuenta de destino"
              allowWithoutSource={false}
              sources={state.accounts.filter((a) => a.id !== form.accountId)}
              value={form.targetId}
              onValueChange={(targetId) => change({ targetId, targetIncludedInAdjustmentId: "" })}
            />
          )}
          {["income", "expense"].includes(form.kind) && (
            <>
              <SelectField
                label="Categoría"
                value={form.category}
                onValueChange={(category) => change({ category })}
                options={state.categories.map((name) => ({
                  value: name,
                  label: name,
                }))}
              />
              <Link href="/mi-dinero/categorias" className={quietLink}>
                Gestionar categorías →
              </Link>
            </>
          )}
          {form.kind === "disbursement" && (
            <SelectField
              label="Compromiso del dinero recibido"
              value={form.commitmentId}
              onValueChange={(commitmentId) => change({ commitmentId })}
              options={state.commitments
                .filter((c) => c.kind === "chain")
                .map((c) => ({ value: c.id, label: c.name }))}
            />
          )}
          <TextField
            label="Fecha del movimiento"
            type="date"
            max={localToday()}
            value={form.date}
            onChange={(e) => change({ date: e.target.value, includedInAdjustmentId: "", targetIncludedInAdjustmentId: "" })}
            required
          />
          {canInclude && <details className="space-y-3">
            <summary className="min-h-control cursor-pointer py-3 text-brand">¿Este movimiento ya estaba en tu saldo real?</summary>
            <p className="text-caption text-subtle">Usa esta opción solo si al actualizar el saldo el {dateLabel(latestAdjustment.date)} ya habías recibido o gastado este dinero. La fecha por sí sola no lo confirma.</p>
            <label className="flex min-h-control items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand" checked={included}
                onChange={e => change({ includedInAdjustmentId: e.target.checked ? latestAdjustment.id : "", allowZero: false })} />
              <span>{form.kind === "transfer" ? "El saldo de origen ya incluye la transferencia: no descontar otra vez" : "Ya estaba incluido: guardar sin cambiar el saldo"}</span>
            </label>
          </details>}
          {canIncludeTarget && <details className="space-y-3">
            <summary className="min-h-control cursor-pointer py-3 text-brand">¿El saldo de destino ya incluye esta transferencia?</summary>
            <p className="text-caption text-subtle">Al actualizar {target?.name} el {dateLabel(targetAdjustment.date)}, ¿ese dinero ya había llegado? Marca solo si el saldo registrado ya lo contiene.</p>
            <label className="flex min-h-control items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand" checked={!!form.targetIncludedInAdjustmentId}
                onChange={e => change({ targetIncludedInAdjustmentId: e.target.checked ? targetAdjustment.id : "" })} />
              <span>El saldo de destino ya la incluye: no sumar otra vez</span>
            </label>
          </details>}
          <TextField
            label="Nota del movimiento (opcional)"
            maxLength={200}
            value={form.note}
            onChange={(e) => change({ note: e.target.value })}
          />
          {shortage > 0 && form.kind === "expense" && (
            <Notice title="El saldo registrado no alcanza" tone="warning">
              <p>
                Actualiza el saldo real en Mi dinero o conserva la salida
                completa dejando el saldo en $0.
              </p>
              <label className="flex min-h-control items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.allowZero}
                  onChange={(e) => change({ allowZero: e.target.checked })}
                />
                Continuar en $0 y guardar diferencia por conciliar
              </label>
            </Notice>
          )}
          {error && (
            <Notice title="Revisa el movimiento" tone="error">
              {error}
            </Notice>
          )}
          <Button
            type="submit"
            disabled={form.amountCents === null || form.amountCents === 0}
          >
            Revisar movimiento
          </Button>
        </form>
      ) : (
        <>
          <Summary
            label="Movimiento por registrar"
            items={[
              { label: "Tipo", value: title },
              { label: "Fecha", value: dateLabel(form.date) },
              ...(["income", "expense"].includes(form.kind)
                ? [{ label: "Categoría", value: form.category }]
                : []),
              { label: "Importe", value: formatMoney(operation.amountCents) },
              { label: "Cuenta", value: account?.name },
              {
                label: "Saldo actual",
                value: formatMoney(account?.balanceCents ?? 0),
              },
              {
                label: "Saldo resultante",
                value: formatMoney(
                  included ? (account?.balanceCents ?? 0) : credit
                    ? (account?.balanceCents ?? 0) + operation.amountCents
                    : Math.max(
                        0,
                        (account?.balanceCents ?? 0) - operation.amountCents,
                      ),
                ),
              },
              ...(form.kind === "transfer"
                ? [
                    {
                      label: "Destino",
                      value: state.accounts.find((a) => a.id === form.targetId)
                        ?.name,
                    },
                    {
                      label: "Saldo resultante en destino",
                      value: formatMoney(
                        (state.accounts.find((a) => a.id === form.targetId)
                          ?.balanceCents ?? 0) + (form.targetIncludedInAdjustmentId ? 0 : operation.amountCents),
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {included && form.kind !== "transfer" && <Notice title="Sin volver a cambiar el saldo">
            El importe se registra en el historial y su categoría, vinculado al saldo real que ya lo contenía. No se suma ni se descuenta otra vez.
          </Notice>}
          {form.note && <p>Nota: {form.note}</p>}
          {form.kind === "transfer" && (
            <Notice title="Una transferencia propia no es un gasto">
              {included ? "Origen: se conserva el saldo porque ya incluía la transferencia." : "Origen: se descuenta el importe."}{" "}
              {form.targetIncludedInAdjustmentId ? "Destino: se conserva el saldo porque ya la incluía." : "Destino: se suma el importe."}
            </Notice>
          )}
          {shortage > 0 && (
            <Notice title="Diferencia por conciliar">
              {formatMoney(shortage)}. No se descontará de futuros ingresos.
            </Notice>
          )}
          <Button
            disabled={revision !== state.revision}
            onClick={async () => {
              if (
                await update((current) => {
                  if (current.revision !== revision)
                    throw new Error("El saldo cambió; revisa nuevamente.");
                  return recordMovement(current, operation);
                })
              )
                setDone(operation);
            }}
          >
            Confirmar movimiento
          </Button>
          {revision !== state.revision && (
            <Notice title="Los saldos cambiaron">
              Vuelve a los datos y revisa otra vez.
            </Notice>
          )}
        </>
      )}
    </>
  );
}
