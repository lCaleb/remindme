"use client";
import { useDemo } from "@/components/finance/demo-provider";
import { BalanceEditor } from "@/components/finance/balance-editor";
import { Panel } from "@/components/ui/panel";
import { HistoryList } from "@/components/finance/history-list";
import Link from "next/link";
import { actionLink, quietLink } from "@/components/finance/finance-workspace";
import { Summary } from "@/components/ui/summary";
import {
  available,
  balance,
  dateLabel,
  reserved,
  accountKindLabel,
} from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";

export default function MoneyPage() {
  const { state, remote } = useDemo();
  return (
    <>
      <Panel>
        <h1 className="font-title text-title">Tu dinero, claro.</h1>
        <p className="mt-4 text-subtle">
          Puedes actualizarlo sin reconstruir todos tus ingresos.
        </p>
        <p className="mt-6 text-caption text-subtle">
          Saldo registrado
        </p>
        <p className="font-amount text-amount">{formatMoney(balance(state))}</p>
      </Panel>
      <div className="flex flex-wrap gap-3">
        {!state.accounts.length ? <Link href="/mi-dinero/cuentas?crear=1" className={actionLink}>Añadir mi primera cuenta</Link> : <>
        <Link href="/mi-dinero/movimiento?tipo=income" className={actionLink}>
          Recibí dinero
        </Link>
        <Link href="/mi-dinero/movimiento?tipo=expense" className={quietLink}>
          Registrar salida
        </Link>
        </>}
      </div>
      <details className="space-y-3">
        <summary className="min-h-control cursor-pointer py-3 font-medium text-brand">
          Más opciones
        </summary>
        <div className="grid gap-3 border-t border-line pt-3">
          <Link
            href="/mi-dinero/movimiento?tipo=transfer"
            className={quietLink}
          >
            Transferir entre mis cuentas
          </Link>
          <Link href="/reservas" className={quietLink}>
            Apartar para un compromiso
          </Link>
          <Link href="/mi-dinero/categorias" className={quietLink}>
            Categorías
          </Link>
          <Link href="/mi-dinero/cuentas?crear=1" className={quietLink}>
            Añadir cuenta
          </Link>
          <Link href="/mi-dinero/cuentas" className={quietLink}>
            Administrar cuentas y efectivo
          </Link>
        </div>
        <p className="text-caption text-subtle">
          Apartar es separar dinero para un compromiso sin pagarlo todavía. Tu
          saldo no cambia; ese importe deja de estar libre para otros gastos.
        </p>
      </details>
      {reserved(state) > 0 && (
        <Summary
          label="Dinero apartado"
          items={[
            {
              label: "Apartado para compromisos",
              value: formatMoney(reserved(state)),
            },
            {
              label: "Disponible para otros gastos",
              value: formatMoney(available(state)),
            },
          ]}
        />
      )}
      {state.accounts.map((account) => (
        <Panel
          variant="list"
          key={account.id}
          aria-labelledby={`account-${account.id}`}
          className="space-y-4"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <h2
              id={`account-${account.id}`}
              className="font-subtitle text-subtitle font-medium"
            >
              {account.name}
            </h2>
            <p className="font-amount font-medium">
              {formatMoney(account.balanceCents)}
            </p>
          </div>
          <p className="text-caption text-subtle">
            {accountKindLabel(account)}
          </p>
          <Link
            href={`/mi-dinero/cuentas?editar=${account.id}`}
            className={quietLink}
          >
            Editar cuenta
          </Link>
          <p className="text-caption text-subtle">
            {account.reconciled
              ? `Saldo revisado: ${dateLabel(account.updated)}`
              : "Saldo por actualizar cuando puedas"}
          </p>
          <details>
            <summary className="min-h-control cursor-pointer py-3 text-brand">
              Actualizar saldo real
            </summary>
            <BalanceEditor accountId={account.id} />
          </details>
        </Panel>
      ))}
      <section className="space-y-3" aria-labelledby="movements-title">
        <h2
          id="movements-title"
          className="font-subtitle text-subtitle font-medium"
        >
          Movimientos
        </h2>
        <HistoryList records={state.records} />
        {remote && <details>
          <summary className="min-h-control cursor-pointer py-3 text-brand">Exportar mis registros</summary>
          <p className="text-caption text-subtle">Descarga tus cuentas, compromisos, movimientos e historial de cambios en JSON. Los formularios y pagos sin confirmar quedan fuera.</p>
          <a href="/api/finance/export" className={quietLink}>Descargar mis datos →</a>
        </details>}
      </section>
    </>
  );
}
