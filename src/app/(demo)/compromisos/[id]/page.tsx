"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { actionLink, quietLink } from "@/components/finance/finance-workspace";
import { Panel } from "@/components/ui/panel";
import { Summary } from "@/components/ui/summary";
import { Notice } from "@/components/ui/notice";
import {
  amountLabel,
  commitmentAmount,
  hasInterest,
  kindLabel,
} from "@/lib/demo-finance";
import { HistoryList } from "@/components/finance/history-list";
import { CommitmentFinanceSummary } from "@/components/finance/commitment-finance-summary";
import { CounterpartCard } from "@/components/finance/counterpart-card";
import { InstallmentSummary } from "@/components/finance/installment-summary";
import { formatMoney } from "@/lib/money";

export default function CommitmentPage() {
  const { id } = useParams<{ id: string }>();
  const { state } = useDemo();
  const item = state.commitments.find((commitment) => commitment.id === id);
  if (!item)
    return (
      <>
        <h1 className="font-title text-title">
          No encontramos ese compromiso.
        </h1>
        <Link className={quietLink} href="/compromisos">
          Volver a compromisos
        </Link>
      </>
    );
  const records = state.records.filter(
    (record) =>
      record.applications?.some((part) => part.commitmentId === item.id) ||
      (!record.applications && record.commitment === item.name),
  );
  return (
    <>
      <Link href="/compromisos" className={quietLink}>
        ← Compromisos
      </Link>
      <Panel>
        <h1 className="font-title text-title">{item.name}</h1>
        <p className="mt-4 text-subtle">
          {kindLabel(item)} ·{" "}
          {hasInterest(item)
            ? "Capital separado de intereses y cargos."
            : item.kind === "saving"
              ? "Cada aporte aumenta tu acumulado; la meta es opcional."
              : "Los abonos cubren primero las cuotas antiguas y después las futuras."}
        </p>
        <p className="mt-6 text-caption text-subtle">{amountLabel(item)}</p>
        <p className="font-amount text-amount">
          {formatMoney(commitmentAmount(item))}
        </p>
      </Panel>
      {item.kind === "saving" && (
        <Summary
          label="Meta de ahorro"
          items={[
            {
              label: "Meta",
              value:
                item.goalCents === null || item.goalCents === undefined
                  ? "Sin meta"
                  : formatMoney(item.goalCents),
            },
          ]}
        />
      )}
      {hasInterest(item) && <CommitmentFinanceSummary item={item} />}
      {item.kind === "chain" && (
        <Summary
          label="Dinero recibido del compromiso"
          items={[
            {
              label: "Dinero recibido",
              value: formatMoney(item.disbursedCents ?? 0),
            },
          ]}
        />
      )}
      {item.schedule?.mode === "recurring" && (
        <Notice
          title={
            item.schedule.end
              ? "Aportes hasta la fecha final"
              : "Recurrencia sin fecha final"
          }
        >
          Días {item.schedule.days.join(", ")} de cada mes. La proyección se
          amplía al consultar el calendario o registrar adelantos. No es una
          deuda por todas las cuotas futuras.
        </Notice>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href={`/compromisos/${item.id}/editar`} className={quietLink}>
          Editar compromiso →
        </Link>
        {item.kind === "chain" && (
          <Link
            href={`/mi-dinero/movimiento?tipo=disbursement&compromiso=${item.id}`}
            className={quietLink}
          >
            Registrar dinero recibido →
          </Link>
        )}
      </div>
      <CounterpartCard id={item.counterpartId} />
      <p className="text-caption text-subtle">
        Avisos de vencimiento:{" "}
        {item.reminder === "off"
          ? "desactivados"
          : item.reminder === "custom"
            ? `${item.reminderDays ?? 2} días antes`
            : state.settings.dueEnabled
              ? `heredados, ${state.settings.dueDays} días antes`
              : "desactivados en ajustes generales"}
        . Los envíos estarán disponibles cuando activemos los avisos.
      </p>
      {item.pendingBreakdownCents > 0 && (
        <Notice title="Desglose pendiente">
          {formatMoney(item.pendingBreakdownCents)} en pagos registrados sin
          reducir capital hasta conciliar el desglose.
        </Notice>
      )}
      <Link
        href={`/pagos?compromiso=${item.id}&volver=detalle`}
        className={actionLink}
      >
        Registrar pago
      </Link>
      <section className="space-y-3" aria-labelledby="installments-title">
        <h2
          id="installments-title"
          className="font-subtitle text-subtitle font-medium"
        >
          Cuotas
        </h2>
        <InstallmentSummary rows={item.installments} confirmed />
      </section>
      <section className="space-y-3" aria-labelledby="history-title">
        <h2
          id="history-title"
          className="font-subtitle text-subtitle font-medium"
        >
          Historial
        </h2>
        <HistoryList records={records} />
      </section>
    </>
  );
}
