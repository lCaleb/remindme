"use client";
import { useViewScroll } from "@/components/finance/use-view-scroll";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BackControl } from "@/components/ui/back-control";
import { useDemo } from "@/components/finance/demo-provider";
import { useDemoForm } from "@/components/finance/use-demo-form";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { SourceSelect } from "@/components/ui/source-select";
import { Notice } from "@/components/ui/notice";
import { Summary } from "@/components/ui/summary";
import { available, reserved } from "@/lib/demo-finance";
import {
  releaseReservation,
  reserveMoney,
  startReservedPayment,
} from "@/lib/demo-operations";
import { formatMoney } from "@/lib/money";

export default function ReservationsPage() {
  return (
    <Suspense fallback={<p>Preparando reservas…</p>}>
      <ReservationContent />
    </Suspense>
  );
}
function ReservationContent() {
  const { state, update } = useDemo();
  const router = useRouter();
  const params = useSearchParams();
  const [id, setId] = useState(() => crypto.randomUUID());
  const [form, change] = useDemoForm("reserve", {
    id,
    accountId:
      state.accounts.find((a) => a.id === params.get("cuenta"))?.id ??
      state.accounts[0]?.id ??
      "",
    amounts: {} as { [key: string]: number | null },
  });
  const [review, setReview] = useState(false);
  useViewScroll(review);
  const [revision, setRevision] = useState(-1);
  const [error, setError] = useState("");
  const parts = Object.entries(form.amounts).map(
    ([commitmentId, amountCents]) => ({
      commitmentId,
      amountCents: amountCents ?? 0,
    }),
  );
  const total = parts.reduce((sum, part) => sum + part.amountCents, 0);
  return (
    <>
      {review ? (
        <BackControl
          label="Volver a los importes"
          onBack={() => setReview(false)}
        />
      ) : (
        <BackControl href="/mi-dinero" label="Volver a Mi dinero" />
      )}
      <h1 className="font-title text-title">
        Aparta dinero para tus compromisos.
      </h1>
      <p className="text-subtle">
        Apartar guarda una parte de tu dinero para un compromiso. Sigue en tu
        cuenta, pero deja de estar libre para otros gastos. Solo se descuenta al
        registrar el pago.
      </p>
      <Summary
        label="Dinero de la cuenta"
        items={[
          {
            label: "Reservado",
            value: formatMoney(reserved(state, form.accountId)),
          },
          {
            label: "Libre",
            value: formatMoney(available(state, form.accountId)),
          },
        ]}
      />
      {!review ? (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              reserveMoney(state, form.accountId, parts, form.id);
              setError("");
              setRevision(state.revision);
              setReview(true);
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          <SourceSelect
            label="¿De qué cuenta reservas?"
            allowWithoutSource={false}
            sources={state.accounts}
            value={form.accountId}
            onValueChange={(accountId) => change({ accountId })}
          />
          {state.commitments.map((c) => (
            <MoneyInput
              key={c.id}
              label={`Reservar para ${c.name}`}
              valueCents={form.amounts[c.id] ?? null}
              onValueChange={(amountCents) =>
                change({ amounts: { ...form.amounts, [c.id]: amountCents } })
              }
            />
          ))}
          {error && (
            <Notice title="Revisa las reservas" tone="error">
              {error}
            </Notice>
          )}
          <Button type="submit">Revisar reservas</Button>
        </form>
      ) : (
        <>
          <Summary
            label="Reparto reservado"
            items={parts
              .filter((p) => p.amountCents > 0)
              .map((p) => ({
                label:
                  state.commitments.find((c) => c.id === p.commitmentId)
                    ?.name ?? "Compromiso",
                value: formatMoney(p.amountCents),
              }))}
          />
          <p>Total por reservar: {formatMoney(total)}</p>
          <Button
            disabled={revision !== state.revision}
            onClick={async () => {
              if (
                await update((current) => {
                  if (current.revision !== revision)
                    throw new Error(
                      "El dinero disponible cambió; revisa la reserva.",
                    );
                  return reserveMoney(current, form.accountId, parts, form.id);
                })
              ) {
                setReview(false);
                setId(crypto.randomUUID());
              }
            }}
          >
            Confirmar reservas
          </Button>
          {revision !== state.revision && (
            <Notice title="El dinero disponible cambió">
              Vuelve y revisa los importes.
            </Notice>
          )}
        </>
      )}
      <section className="space-y-3" aria-labelledby="reservations-title">
        <h2
          id="reservations-title"
          className="font-subtitle text-subtitle font-medium"
        >
          Reservas actuales
        </h2>
        {!state.reservations.length && (
          <p className="text-subtle">Todavía no hay dinero reservado.</p>
        )}
        {state.reservations.map((r) => (
          <article key={r.id} className="space-y-2 border-b border-line py-3">
            <p>
              {state.commitments.find((c) => c.id === r.commitmentId)?.name} ·{" "}
              {formatMoney(r.amountCents)}
            </p>
            <p className="text-caption text-subtle">
              {state.accounts.find((a) => a.id === r.accountId)?.name} · La
              cuota sigue pendiente
            </p>
            <Button
              variant="quiet"
              onClick={async () =>
                await update((current) => releaseReservation(current, r.id))
              }
            >
              Liberar reserva
            </Button>
          </article>
        ))}
        {state.reservations.some((r) => r.accountId === form.accountId) && (
          <Button
            onClick={async () => {
              if (
                await update((current) =>
                  startReservedPayment(current, form.accountId),
                )
              )
                router.push("/pagos?volver=reservas");
            }}
          >
            Usar reservas para registrar un pago
          </Button>
        )}
      </section>
    </>
  );
}
