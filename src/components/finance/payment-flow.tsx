"use client";
import { HistoricalPaymentNote } from "./historical-payment-note";
import { useViewScroll } from "./use-view-scroll";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDemo } from "./demo-provider";
import { BalanceEditor } from "./balance-editor";
import { PaymentPartFields } from "./payment-part-fields";
import { PaymentInterestEstimate } from "./payment-interest-estimate";
import { CommitmentFinanceAdjustment } from "./commitment-finance-adjustment";
import { PaymentDraftActions } from "./payment-draft-actions";
import { CommitmentCounterpartEditor } from "./commitment-counterpart-editor";
import { CounterpartCard } from "./counterpart-card";
import { HistoricalPaymentOptions } from "./historical-payment-options";
import { actionLink, quietLink } from "./finance-workspace";
import { BackControl } from "@/components/ui/back-control";
import {
  discardPaymentDraft,
  persistPaymentDraft,
} from "@/lib/demo-operations";
import { paymentReturn } from "@/lib/payment-navigation";
import { Button } from "@/components/ui/button";
import { SourceSelect } from "@/components/ui/source-select";
import { TextField } from "@/components/ui/text-field";
import { Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import {
  confirmPayment,
  dateLabel,
  hasInterest,
  localToday,
  newDraft,
  nextInstallment,
  paymentBase,
  paymentError,
  paymentParts,
  paymentPreview,
  paymentTotal,
  type Commitment,
  type Draft,
  type DemoState,
  type PaymentPart,
} from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";

type Step = "choose" | "resume" | "edit" | "counterpart" | "review" | "success" | "registered" | "uncertain";
function preparePayment(state: DemoState, id: string, source?: string): Draft {
  return {
    ...newDraft(state, id),
    source: state.accounts.some((account) => account.id === source)
      ? source!
      : (state.accounts[0]?.id ?? "none"),
  };
}

function ApplicationPreview({
  commitment,
  draft,
  part,
  counterpartName,
}: {
  commitment: Commitment;
  draft: Draft;
  part: PaymentPart;
  counterpartName?: string;
}) {
  const preview = paymentPreview(commitment, { ...draft, ...part });
  const rows = preview.installments.flatMap((row) => {
    const original = commitment.installments.find(
      (item) => (item.occurrence ?? item.date) === (row.occurrence ?? row.date),
    );
    const before = original?.remainingCents ?? row.originalCents ?? 0;
    return before === row.remainingCents
      ? []
      : [
          {
            label: dateLabel(row.date),
            value: `${formatMoney(before)} → ${formatMoney(row.remainingCents)}`,
          },
        ];
  });
  return (
    <section
      className="space-y-3"
      aria-label={`Aplicación para ${commitment.name}`}
    >
      <h2 className="font-subtitle text-subtitle font-medium">
        {commitment.name} · {formatMoney(part.amountCents ?? 0)}
      </h2>
      <p className="text-caption text-subtle">
        A quién pagas: {counterpartName ?? "Sin contraparte asociada"}.
      </p>
      {rows.length > 0 && (
        <Summary label={`Cuotas de ${commitment.name}`} items={rows} />
      )}
      {commitment.kind === "saving" && (
        <Notice title="Acumulado después del aporte">
          {formatMoney(preview.accumulatedCents ?? 0)}
          {commitment.goalCents
            ? ` · Meta: ${formatMoney(commitment.goalCents)}`
            : " · Sin meta obligatoria"}
        </Notice>
      )}
      {hasInterest(commitment) && (
        part.bankMode === "auto" ? <PaymentInterestEstimate item={commitment} part={part} date={draft.date} /> :
        <Notice
          title={
            part.bankMode === "pending"
              ? "Desglose por conciliar"
              : "Capital después del pago"
          }
        >
          {part.bankMode === "pending"
            ? "El pago se registra sin inventar una reducción del capital."
            : formatMoney(preview.capitalCents)}
          {part.bankMode === "capital" && <p>No cubre ni adelanta cuotas.</p>}
        </Notice>
      )}
    </section>
  );
}

export function PaymentFlow({
  requestedId,
  requestedSource,
  returnOrigin,
  returnCommitmentId,
}: {
  requestedId?: string;
  requestedSource?: string;
  returnOrigin?: string;
  returnCommitmentId?: string;
}) {
  const { state, update } = useDemo();
  const requestedCommitment = state.commitments.find(
    (item) => item.id === requestedId,
  );
  const [step, setStep] = useState<Step>(() =>
    requestedCommitment && !state.draft ? "edit" : "resume",
  );
  const [transientDraft, setTransientDraft] = useState<Draft | null>(() =>
    requestedCommitment && !state.draft
      ? preparePayment(state, requestedCommitment.id, requestedSource)
      : null,
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [counterpartTargetId, setCounterpartTargetId] = useState<string | null>(
    null,
  );
  const returnDestination = paymentReturn(
    returnOrigin,
    requestedId ??
      (returnOrigin === "detalle" ? state.draft?.commitmentId : undefined),
    state.commitments.some((item) => item.id === returnCommitmentId)
      ? returnCommitmentId
      : undefined,
  );
  useViewScroll(step);
  const [allowZero, setAllowZero] = useState(false);
  const [reviewRevision, setReviewRevision] = useState(-1);
  const [adjusting, setAdjusting] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const [registeredId, setRegisteredId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const draft = transientDraft ?? state.draft;
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [step, draft?.id]);
  const base = draft ? paymentBase(state, draft) : state;
  const commitment = base.commitments.find(
    (item) => item.id === draft?.commitmentId,
  );
  const account = base.accounts.find((item) => item.id === draft?.source);
  const amount = draft ? paymentTotal(draft) : 0;
  const shortage = account && !draft?.includedInAdjustmentId ? Math.max(0, amount - account.balanceCents) : 0;
  async function start(id: string, replaceId?: string) {
    if (state.draft && state.draft.commitmentId !== id && !replaceId) {
      setPendingId(id);
      return;
    }
    if (
      replaceId &&
      !await update((current) => discardPaymentDraft(current, replaceId))
    )
      return;
    setTransientDraft(
      state.draft && !replaceId
        ? null
        : preparePayment(state, id, requestedSource),
    );
    setStep("edit");
    setPendingId(null);
    setError(null);
  }
  const pending = state.commitments.find((item) => item.id === pendingId);
  const switchPrompt =
    pending && draft ? (
      <Notice title={`¿Cambiar a ${pending.name}?`}>
        <p>
          Tienes datos sin confirmar de {commitment?.name}. Cambiar descarta
          solo ese borrador; no modifica pagos ni saldos.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => start(pending.id, draft.id)}
          >
            Descartar borrador y cambiar
          </Button>
          <Button variant="quiet" onClick={() => setPendingId(null)}>
            Conservar mi borrador
          </Button>
        </div>
      </Notice>
    ) : null;
  async function patch(change: Partial<Draft>) {
    if (
      !draft ||
      !Object.entries(change).some(
        ([key, value]) =>
          JSON.stringify(value) !== JSON.stringify(draft[key as keyof Draft]),
      )
    )
      return;
    const resetInclusion = !draft.editingId && ["source", "date", "amountCents", "allocations"].some(key => Object.hasOwn(change, key));
    const next = { ...draft, ...(resetInclusion ? { includedInAdjustmentId: undefined } : {}), ...change, savedAt: new Date().toISOString() };
    if (
      await update((current) =>
        persistPaymentDraft(current, next, transientDraft ? null : draft),
      )
    )
      setTransientDraft(null);
    setAllowZero(false);
    setError(null);
  }
  async function review() {
    if (!draft) return;
    const next = {
      ...draft,
      revision: state.revision,
      savedAt: new Date().toISOString(),
    };
    const message = paymentError(state, next);
    if (message) {
      setError(message);
      return;
    }
    if (
      await update((current) => {
        if (current.revision !== state.revision)
          throw new Error("Los datos cambiaron; revisa el borrador otra vez.");
        return persistPaymentDraft(
          current,
          next,
          transientDraft ? null : draft,
        );
      })
    ) {
      setTransientDraft(null);
      setReviewRevision(state.revision);
      setAllowZero(false);
      setStep("review");
      setError(null);
    }
  }
  if (step === "counterpart" && draft && counterpartTargetId)
    return (
      <CommitmentCounterpartEditor
        key={counterpartTargetId}
        commitmentId={counterpartTargetId}
        onDone={() => {
          setCounterpartTargetId(null);
          setStep("edit");
          setAllowZero(false);
          setError(null);
        }}
      />
    );
  const result = state.records.find((item) => item.id === resultId);
  if (step === "uncertain" && noteDraft) return <HistoricalPaymentNote draft={noteDraft} onBack={() => setStep("edit")} />;
  if (step === "registered" || step === "uncertain") {
    const record = state.records.find(r => r.id === registeredId && ["payment", "payment_note"].includes(r.kind) && r.status !== "corrected" &&
      r.applications?.some(a => a.commitmentId === draft?.commitmentId));
    return <>
      <BackControl label="Volver a los datos del pago" onBack={() => setStep("edit")} />
      <h1 ref={title} tabIndex={-1} className="font-title text-title">{step === "registered" ? "Este pago ya estaba registrado." : "Primero hay que identificar el pago."}</h1>
      {step === "registered" && record ? <>
        <Summary label="Pago ya registrado" items={[
          { label: "Compromiso", value: record.commitment }, { label: "Fecha", value: dateLabel(record.date) },
          { label: "Importe registrado", value: formatMoney(record.amountCents) }, { label: "Origen registrado", value: record.account },
        ]} />
        <Notice title="Sin duplicar el pago">Estás consultando el registro existente. No se creó otro pago ni se cambiaron cuentas, deuda, cuotas o reservas. {record.kind === "payment_note" ? "Es un antecedente informativo ya incluido en los saldos; no se aplicó a capital ni a cuotas." : record.accountId === "none" && "Este pago se registró sin descontar cuentas. Asociar después una salida de dinero requiere una conciliación aparte."}</Notice>
        <Link href={`/compromisos/${draft?.commitmentId}`} className={quietLink}>Ver historial del compromiso →</Link>
      </> : <Notice title="No se aplicó ningún abono">
        {step === "registered" ? "Ese registro ya no está disponible como pago vigente. Revisa el historial actualizado." : "Un saldo de deuda no identifica qué cuotas cubrió ese pago ni su distribución de capital e intereses. No lo aplicaremos otra vez sin aclararlo. La conciliación de un pago incluido en la deuda sin registro todavía está pendiente de definir."}
      </Notice>}
    </>;
  }
  if (step === "success" && result)
    return (
      <>
        <BackControl {...returnDestination} />
        <Panel>
          <h1 ref={title} tabIndex={-1} className="font-title text-title">
            Un pago menos, un respiro más.
          </h1>
          <p className="mt-4">{result.commitment}</p>
          <p className="font-amount text-amount">
            {formatMoney(result.amountCents)}
          </p>
          <p className="text-subtle">
            {dateLabel(result.date)} · {result.account}
          </p>
        </Panel>
        <Notice title="Pago registrado" tone="success">
          {result.detail}
        </Notice>
        {result.correctsId && (
          <Notice title="Corrección confirmada">
            El original queda en el historial como sustituido. Solo cuenta el
            nuevo efecto.
          </Notice>
        )}
        {result.account !== "Sin afectar saldos" && (
          <Summary
            label="Resultado del pago"
            items={[
              { label: "Nuevo saldo", value: formatMoney(result.afterCents) },
            ]}
          />
        )}
        {result.applications?.map(application => {
          const item = state.commitments.find(c => c.id === application.commitmentId);
          return item && hasInterest(item) ? <section key={item.id} className="space-y-3" aria-label={`Saldo de ${item.name}`}>
            <p>{item.name}: capital {item.capitalEstimated ? "estimado " : ""}{formatMoney(item.capitalCents)}.</p>
            <CommitmentFinanceAdjustment item={item} kind="balance" />
          </section> : null;
        })}
        {result.shortageCents > 0 && (
          <Notice title="Actualiza el saldo cuando puedas">
            El saldo queda en $0. Diferencia por conciliar:{" "}
            {formatMoney(result.shortageCents)}. No se descontará de futuros
            ingresos.
          </Notice>
        )}
        {returnDestination.href !== "/" && (
          <Link href="/" className={actionLink}>
            Volver al inicio
          </Link>
        )}
        <Link href="/mi-dinero" className={quietLink}>
          Ver movimiento →
        </Link>
      </>
    );
  if (!draft || !commitment || step === "choose")
    return (
      <>
        <BackControl {...returnDestination} />
        <h1 ref={title} tabIndex={-1} className="font-title text-title">
          ¿Qué pagaste?
        </h1>
        <p className="text-subtle">
          Elige el primer compromiso. Después puedes añadir otros al mismo pago.
        </p>
        {!state.commitments.length && <Notice title="Todavía no hay compromisos"><Link href="/compromisos/nuevo" className={quietLink}>Crear mi primer compromiso →</Link></Notice>}
        {state.draft && commitment && !transientDraft && (
          <Notice title="Tu borrador se conserva">
            <p>
              {commitment.name} · {formatMoney(amount)}. Volver a esta lista no
              registra ni borra el pago.
            </p>
            <Button variant="quiet" onClick={() => setStep("edit")}>
              Continuar con el borrador
            </Button>
          </Notice>
        )}
        {switchPrompt}
        {requestedId &&
          !state.commitments.some((item) => item.id === requestedId) && (
            <Notice title="Ese compromiso no está disponible">
              Elige el compromiso que quieres pagar.
            </Notice>
          )}
        {state.commitments
          .filter(
            (item) =>
              nextInstallment(item) ||
              hasInterest(item) ||
              item.kind === "saving" ||
              item.schedule?.mode === "recurring",
          )
          .toSorted(
            (a, b) =>
              Number(b.id === requestedId) - Number(a.id === requestedId),
          )
          .map((item) => (
            <Button
              key={item.id}
              variant="secondary"
              className="w-full justify-between text-left"
              onClick={() => start(item.id)}
            >
              <span>
                {item.name}
                {item.id === requestedId ? " · Seleccionado" : ""}
              </span>
              <span>
                {formatMoney(
                  nextInstallment(item)?.remainingCents ??
                    item.schedule?.amountCents ??
                    0,
                )}
              </span>
            </Button>
          ))}
      </>
    );
  if (step === "resume")
    return (
      <>
        <BackControl {...returnDestination} />
        {requestedCommitment &&
          requestedCommitment.id !== draft.commitmentId && (
            <Notice title="Ya tienes otro pago en borrador">
              <p>
                Entraste para pagar {requestedCommitment.name}, pero hay datos
                sin confirmar de {commitment.name}.
              </p>
              <Button
                variant="quiet"
                onClick={() => setPendingId(requestedCommitment.id)}
              >
                Abrir {requestedCommitment.name}
              </Button>
            </Notice>
          )}
        {switchPrompt}
        <h1 ref={title} tabIndex={-1} className="font-title text-title">
          Tu pago sigue aquí.
        </h1>
        <Notice title="Borrador sin confirmar">
          <p>
            {commitment.name} · Total: {formatMoney(amount)}
          </p>
          <p>
            Guardado:{" "}
            {new Date(draft.savedAt).toLocaleString("es-CO", {
              timeZone: "America/Bogota",
            })}
            . Revisa la fecha, los importes y las cuentas actuales al retomarlo.
          </p>
          <p>No cubrió cuotas ni modificó tus cuentas.</p>
        </Notice>
        {draft.editingId && (
          <Notice title="Estás corrigiendo un pago">
            El original permanece confirmado hasta guardar la corrección.
          </Notice>
        )}
        <PaymentDraftActions
          key={draft.id}
          draftId={draft.id}
          onDiscard={() => {
            setTransientDraft(
              requestedCommitment
                ? preparePayment(state, requestedCommitment.id, requestedSource)
                : null,
            );
            setStep(requestedCommitment ? "edit" : "choose");
          }}
          primary={
            <Button
              onClick={() => {
                setStep("edit");
                setAllowZero(false);
              }}
            >
              Revisar borrador
            </Button>
          }
        />
      </>
    );
  if (step === "review")
    return (
      <>
        <BackControl
          label="Volver a los datos"
          onBack={() => {
            setStep("edit");
            setAllowZero(false);
            setAdjusting(false);
          }}
        />
        <p className="text-caption text-subtle">2 de 2 · Revisión</p>
        <h1 ref={title} tabIndex={-1} className="font-title text-title">
          Así quedaría.
        </h1>
        <Panel>
          <p>
            {paymentParts(draft).length > 1
              ? "Un pago, varios compromisos"
              : commitment.name}
          </p>
          <p className="font-amount text-amount">{formatMoney(amount)}</p>
          <p className="text-subtle">
            {dateLabel(draft.date)} · {account?.name ?? "Sin afectar saldos"}
          </p>
        </Panel>
        {draft.editingId && (
          <Notice title="Sustituir el pago original">
            <p>
              La revisión revierte su efecto anterior y aplica este nuevo
              registro. El original sigue confirmado hasta aceptar.
            </p>
            <p>Motivo: {draft.correctionReason}</p>
          </Notice>
        )}
        {paymentParts(draft).map((part) => {
          const item = base.commitments.find((c) => c.id === part.commitmentId);
          return item ? (
            <ApplicationPreview
              key={item.id}
              commitment={item}
              draft={draft}
              part={part}
              counterpartName={
                state.counterparts.find(
                  (counterpart) =>
                    counterpart.id ===
                    state.commitments.find(
                      (item) => item.id === part.commitmentId,
                    )?.counterpartId,
                )?.name
              }
            />
          ) : null;
        })}
        {account ? (
          <Summary
            label="Efecto en la cuenta"
            items={[
              {
                label: draft.editingId
                  ? "Saldo antes del pago original"
                  : "Saldo actual",
                value: formatMoney(account.balanceCents),
              },
              {
                label: draft.includedInAdjustmentId ? "Pago ya contenido en el saldo real" : "Una sola salida de dinero",
                value: formatMoney(amount),
              },
              {
                label: "Saldo después del pago",
                value: formatMoney(draft.includedInAdjustmentId ? account.balanceCents : Math.max(0, account.balanceCents - amount)),
              },
            ]}
          />
        ) : (
          <Notice title="Sin descontar de tus saldos">
            Se aplicarán los aportes, pero tus cuentas no cambiarán.
          </Notice>
        )}
        {draft.includedInAdjustmentId && <Notice title="Solo cambia lo pendiente del compromiso">
          El pago ya estaba incluido en el saldo real de esta cuenta. Se aplicará al compromiso una vez; no se descontará de la cuenta otra vez.
        </Notice>}
        {shortage > 0 && (
          <Notice
            title={`Tienes ${formatMoney(account!.balanceCents)} registrados en ${account!.name}`}
            tone="warning"
          >
            <p>
              Actualiza el saldo real antes de registrar o continúa dejándolo en
              $0.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {!draft.editingId && (
                <Button
                  variant="secondary"
                  onClick={() => setAdjusting(!adjusting)}
                >
                  Actualizar saldo antes del pago
                </Button>
              )}
              <Button variant="quiet" onClick={() => setAllowZero(true)}>
                Continuar y dejarlo en $0
              </Button>
            </div>
            {allowZero && (
              <p>
                Pago completo. Diferencia por conciliar: {formatMoney(shortage)}
                . No se descontará de futuros ingresos.
              </p>
            )}
            {draft.editingId && (
              <p>
                Para ajustar también el saldo real, descarta la corrección,
                actualiza la cuenta y revisa el historial.
              </p>
            )}
          </Notice>
        )}
        {adjusting && account && (
          <BalanceEditor
            accountId={account.id}
            onDone={() => {
              setAdjusting(false);
              setStep("edit");
              setAllowZero(false);
            }}
          />
        )}
        {draft.note && <p>Nota: {draft.note}</p>}
        {reviewRevision !== state.revision && (
          <Notice title="Los saldos cambiaron" tone="warning">
            Vuelve a los datos y revisa antes de confirmar.
          </Notice>
        )}
        <Button
          disabled={
            reviewRevision !== state.revision || (shortage > 0 && !allowZero)
          }
          onClick={async () => {
            if (
              await update((current) => {
                if (
                  current.revision !== reviewRevision ||
                  JSON.stringify(current.draft) !== JSON.stringify(draft)
                )
                  throw new Error(
                    "El borrador cambió; revisa antes de confirmar.",
                  );
                return confirmPayment(current, allowZero);
              })
            ) {
              setResultId(draft.id);
              setStep("success");
            }
          }}
        >
          Confirmar registro
        </Button>
        <p className="text-caption text-subtle">
          Registra un pago que ya hiciste. No envía dinero al banco.
        </p>
      </>
    );
  return (
    <>
      {requestedCommitment ? (
        <BackControl {...returnDestination} />
      ) : (
        <BackControl
          label="Volver a elegir compromiso"
          onBack={() => {
            setStep("choose");
            setPendingId(null);
          }}
        />
      )}
      {transientDraft && state.draft && (
        <Notice title="Hay otro pago guardado en borrador">
          <p>
            Se guardó desde otra pestaña. Revísalo antes de continuar para
            conservar sus datos.
          </p>
          <Button
            variant="quiet"
            onClick={() => {
              setTransientDraft(null);
              setStep("resume");
            }}
          >
            Revisar borrador guardado
          </Button>
        </Notice>
      )}
      <p className="text-caption text-subtle">1 de 2 · Datos del pago</p>
      <h1 ref={title} tabIndex={-1} className="font-title text-title">
        {draft.allocations?.length
          ? "Un pago, varios destinos."
          : commitment.name}
      </h1>
      {draft.editingId && (
        <Notice title="El pago original sigue confirmado">
          Nada cambia mientras revisas esta corrección.
        </Notice>
      )}
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          review();
        }}
      >
        <PaymentPartFields
          main
          commitment={commitment}
          part={draft}
          date={draft.date}
          correcting={!!draft.editingId}
          onChange={patch}
        />
        <details className="space-y-4">
          <summary className="min-h-control cursor-pointer py-3 text-brand">
            Repartir entre compromisos
          </summary>
          {base.commitments
            .filter((c) => c.id !== commitment.id)
            .map((item) => {
              const extra = draft.allocations?.find(
                (part) => part.commitmentId === item.id,
              );
              return (
                <div
                  key={item.id}
                  className="space-y-4 border-b border-line py-3"
                >
                  <label className="flex min-h-control items-center gap-3">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand"
                      checked={!!extra}
                      onChange={(e) =>
                        patch({
                          allocations: e.target.checked
                            ? [
                                ...(draft.allocations ?? []),
                                newDraft(base, item.id),
                              ]
                            : draft.allocations?.filter(
                                (part) => part.commitmentId !== item.id,
                              ),
                        })
                      }
                    />
                    Incluir {item.name}
                  </label>
                  {extra && (
                    <PaymentPartFields
                      commitment={item}
                      part={extra}
                      date={draft.date}
                      correcting={!!draft.editingId}
                      onChange={(change) =>
                        patch({
                          allocations: draft.allocations?.map((part) =>
                            part.commitmentId === item.id
                              ? { ...part, ...change }
                              : part,
                          ),
                        })
                      }
                    />
                  )}
                </div>
              );
            })}
        </details>
        <p className="font-amount font-medium" aria-live="polite">
          Total del pago: {formatMoney(amount)}
        </p>
        <SourceSelect
          sources={base.accounts}
          value={draft.source}
          disabled={!!draft.editingId && !!draft.includedInAdjustmentId}
          onValueChange={(source) => patch({ source })}
        />
        {draft.editingId && draft.includedInAdjustmentId && <p className="text-caption text-subtle">Esta corrección conserva el saldo real de la cuenta. Solo sustituye lo aplicado al compromiso.</p>}
        {paymentParts(draft).map((part) => {
          const item = state.commitments.find(
            (item) => item.id === part.commitmentId,
          );
          return item ? (
            <CounterpartCard
              key={`${item.id}:${item.counterpartId ?? "none"}`}
              id={item.counterpartId}
              title={
                paymentParts(draft).length > 1
                  ? `Datos de pago · ${item.name}`
                  : "Datos de pago"
              }
              actions={
                <>
                  <Button
                    variant="quiet"
                    disabled={!!draft.editingId}
                    aria-label={`${item.counterpartId ? "Cambiar" : "Asociar"} contraparte de ${item.name}`}
                    onClick={() => {
                      setCounterpartTargetId(item.id);
                      setStep("counterpart");
                    }}
                  >
                    {item.counterpartId
                      ? "Cambiar contraparte"
                      : "Asociar contraparte"}
                  </Button>
                  {draft.editingId && (
                    <p className="text-caption text-subtle">
                      Termina o descarta la corrección del pago antes de cambiar
                      la contraparte.
                    </p>
                  )}
                </>
              }
            />
          ) : null;
        })}
        <TextField
          label="Fecha del pago"
          type="date"
          max={localToday()}
          value={draft.date}
          required
          onChange={(e) => patch({ date: e.target.value })}
        />
        <TextField
          label="Nota opcional"
          maxLength={200}
          value={draft.note}
          onChange={(e) => patch({ note: e.target.value })}
        />
        {!draft.editingId && <HistoricalPaymentOptions state={state} draft={draft} onChange={patch}
          onView={id => { setRegisteredId(id); setStep("registered"); }}
          onUnclear={() => { setNoteDraft(draft); setStep("uncertain"); }} />}
        {draft.editingId && (
          <TextField
            label="Motivo de la corrección"
            required
            maxLength={200}
            value={draft.correctionReason ?? ""}
            onChange={(e) => patch({ correctionReason: e.target.value })}
          />
        )}
        {error && (
          <Notice title="Revisa el pago" tone="error">
            {error}
          </Notice>
        )}
        <Button
          type="submit"
          disabled={paymentParts(draft).some(
            (part) => part.amountCents === null || part.amountCents === 0,
          )}
        >
          Revisar pago
        </Button>
      </form>
      <Link href="/" className={quietLink}>
        {transientDraft ? "Salir a Inicio →" : "Salir y continuar después →"}
      </Link>
      <p className="text-caption text-subtle">
        {transientDraft
          ? "Los valores sugeridos no se guardan hasta que cambies un dato o revises el pago."
          : "Borrador guardado solo en este navegador. No modifica saldos hasta confirmar."}
      </p>
    </>
  );
}
