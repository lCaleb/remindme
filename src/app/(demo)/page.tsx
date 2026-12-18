"use client";

import Link from "next/link";
import { useRef } from "react";
import { Sprout } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { available, balance, reserved, paymentTotal } from "@/lib/demo-finance";
import { PaymentDraftActions } from "@/components/finance/payment-draft-actions";
import { Summary } from "@/components/ui/summary";
import { formatMoney } from "@/lib/money";
import { useDemo } from "@/components/finance/demo-provider";
import { actionLink, quietLink } from "@/components/finance/finance-workspace";
import { CommitmentList } from "@/components/finance/commitment-list";

export default function Home() {
  const { state } = useDemo();
  const registerLink = useRef<HTMLAnchorElement>(null);
  return (
    <>
      <Panel aria-labelledby="home-title">
        <Sprout
          aria-hidden="true"
          className="absolute right-5 top-5 size-5 text-brand opacity-50"
        />
        <h1 id="home-title" className="max-w-60 pr-7 font-title text-title">
          Un paso a la vez.
        </h1>
        <p className="mt-4 font-subtitle text-subtitle text-subtle">
          Tu dinero y tus próximos pagos, en un solo lugar.
        </p>
        <p className="mt-6 text-caption uppercase tracking-widest text-subtle">
          Saldo registrado
        </p>
        <p className="font-amount text-amount tabular-nums">
          {formatMoney(balance(state))}
        </p>
        <p className="text-caption text-subtle">
          {state.accounts.length ? state.accounts.map((a) => a.name).join(" + ") : "Empieza añadiendo tu primera cuenta."}
        </p>
        <Link href={state.accounts.length ? "/mi-dinero" : "/mi-dinero/cuentas?crear=1"} className={`${quietLink} mt-2`}>
          {state.accounts.length ? "Ver y actualizar saldos →" : "Añadir mi primera cuenta →"}
        </Link>
        {state.reservations.length > 0 && (
          <div className="mt-4">
            <Summary
              layout="columns"
              label="Saldo reservado y libre"
              items={[
                { label: "Reservado", value: formatMoney(reserved(state)) },
                {
                  label: "Disponible libre",
                  value: formatMoney(available(state)),
                },
              ]}
            />
          </div>
        )}
      </Panel>
      {state.draft && (
        <Panel
          variant="list"
          aria-label="Pago sin terminar"
          className="space-y-2"
        >
          <p className="font-medium">
            {state.draft.editingId
              ? "Corrección sin terminar"
              : "Pago sin terminar"}
          </p>
          <p className="text-caption text-subtle">
            {state.commitments.find(
              (item) => item.id === state.draft?.commitmentId,
            )?.name ?? "Compromiso"}{" "}
            · {formatMoney(paymentTotal(state.draft))}
          </p>
          <PaymentDraftActions
            key={state.draft.id}
            draftId={state.draft.id}
            onDiscard={() =>
              registerLink.current?.focus({ preventScroll: true })
            }
            primary={
              <Link href="/pagos?volver=inicio" className={quietLink}>
                Retomar borrador →
              </Link>
            }
          />
        </Panel>
      )}
      <Link ref={registerLink} href="/pagos" className={`${actionLink} w-full`}>
        Registrar un pago
      </Link>
      <section aria-labelledby="pinned-title">
        <h2
          id="pinned-title"
          className="font-subtitle text-subtitle font-medium"
        >
          Compromisos fijados
        </h2>
        <CommitmentList
          upcoming
          commitments={state.commitments.filter((item) => item.pinned)}
        />
      </section>
      <section aria-labelledby="next-title">
        <h2 id="next-title" className="font-subtitle text-subtitle font-medium">
          Lo que viene
        </h2>
        <CommitmentList
          upcoming
          commitments={state.commitments.filter((item) => !item.pinned)}
        />
        <Link href="/compromisos" className={quietLink}>
          Ver todos los compromisos →
        </Link>
      </section>
    </>
  );
}
