"use client";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { quietLink } from "./finance-workspace";
import { useDemo } from "./demo-provider";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  beginCorrection,
  hasInterest,
  dateLabel,
  type Record as FinanceRecord,
} from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";

export function HistoryList({ records }: { records: FinanceRecord[] }) {
  const { state, update } = useDemo();
  const router = useRouter();
  const pathname = usePathname();
  if (!records.length)
    return (
      <p className="text-subtle">
        Todavía no hay movimientos registrados.
      </p>
    );
  return (
    <div>
      {records.toReversed().map((record) => (
        <article
          key={record.id}
          className="space-y-2 border-b border-line py-4"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <p className="font-medium">{record.commitment}</p>
            <p className="font-amount">{formatMoney(record.amountCents)}</p>
          </div>
          <p className="text-caption text-subtle">
            {dateLabel(record.date)} · {record.account}
            {record.category ? ` · ${record.category}` : ""}
          </p>
          <p>{record.detail}</p>
          {record.kind === "payment" && record.status !== "corrected" && record.accountId === "none" && (
            state.records.some(r => r.linkedPaymentId === record.id)
              ? <p className="text-caption text-subtle">Salida ya asociada a {state.records.find(r => r.linkedPaymentId === record.id)?.account}. No se repitió el abono al compromiso.</p>
              : <Link className={quietLink} href={`/mi-dinero/movimiento?tipo=expense&pago=${record.id}`}>Asociar la salida de mi cuenta →</Link>
          )}
          {record.status === "corrected" && (
            <Notice title="Registro sustituido por una corrección">
              Permanece en el historial; su efecto fue reemplazado, no se suma
              al corregido.
            </Notice>
          )}
          {record.correctsId && (
            <p className="text-caption text-subtle">
              Corrección{record.correction ? ` registrada el ${dateLabel(record.correction.settledOn)}` : " registrada"}.
              {record.correctionReason ? ` Motivo: ${record.correctionReason}` : ""}
            </p>
          )}
          {record.account !== "Sin afectar saldos" && (
            <p className="text-caption text-subtle">
              Saldo: {formatMoney(record.beforeCents)} →{" "}
              {formatMoney(record.afterCents)}
            </p>
          )}
          {record.targetAccountId && <p className="text-caption text-subtle">Destino: {state.accounts.find(a => a.id === record.targetAccountId)?.name} · {formatMoney(record.targetBeforeCents ?? 0)} → {formatMoney(record.targetAfterCents ?? 0)}</p>}
          {record.correction?.cashPreservedById && <p className="text-caption text-subtle">Se conservó el saldo real actualizado de esta cuenta.</p>}
          {record.applications && record.applications.length > 1 && (
            <ul className="space-y-1 text-caption text-subtle">
              {record.applications.map((part) => (
                <li key={part.commitmentId}>
                  {part.name}: {formatMoney(part.amountCents)}
                </li>
              ))}
            </ul>
          )}
          {record.shortageCents > 0 && (
            <Notice title="Diferencia por conciliar">
              {formatMoney(record.shortageCents)}. No se descontará de futuros
              ingresos.
            </Notice>
          )}
          {record.kind === "payment" &&
            record.status !== "corrected" &&
            (record.before && record.originalDraft && (record.correction || record.revision !== state.revision || record.before.commitments.some(c => hasInterest(c) && record.applications?.some(a => a.commitmentId === c.id))) ? (
              <Link className={quietLink} href={`/pagos/corregir?pago=${record.id}&volver=${encodeURIComponent(pathname)}`}>Corregir este pago →</Link>
            ) : record.before && record.revision === state.revision ? (
              <Button
                variant="quiet"
                onClick={async () => {
                  if (await update((current) => beginCorrection(current, record.id)))
                    router.push(
                      pathname.startsWith("/compromisos/") &&
                        record.originalDraft
                        ? `/pagos?compromiso=${record.originalDraft.commitmentId}&volver=detalle&detalle=${encodeURIComponent(pathname.split("/")[2])}`
                        : "/pagos?volver=dinero",
                    );
                }}
              >
                Corregir este pago
              </Button>
            ) : (
              <p className="text-caption text-subtle">
                La sustitución directa requiere que no haya cambios posteriores
                al pago.
              </p>
            ))}
        </article>
      ))}
    </div>
  );
}
