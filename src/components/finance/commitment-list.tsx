"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { DueItem } from "@/components/ui/due-item";
import { DateBadge } from "@/components/ui/date-badge";
import {
  dateLabel,
  nextInstallment,
  amountLabel,
  commitmentAmount,
  hasInterest,
  kindLabel,
  type Commitment,
} from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";
import { quietLink } from "./finance-workspace";

export function CommitmentList({
  commitments,
  upcoming = false,
}: {
  commitments: Commitment[];
  upcoming?: boolean;
}) {
  const router = useRouter();
  if (upcoming)
    return (
      <div>
        {commitments.map((item, index) => {
          const next = nextInstallment(item);
          return next ? (
            <DueItem
              key={item.id}
              name={item.name}
              dateLabel={dateLabel(next.date)}
              date={next.date}
              connected={
                !!commitments[index + 1] &&
                !!nextInstallment(commitments[index + 1])
              }
              description={
                hasInterest(item)
                  ? "Capital, intereses y cargos"
                  : item.kind === "saving"
                    ? "Aporte al ahorro"
                    : "Sin intereses"
              }
              amountCents={next.remainingCents}
              onPay={() =>
                router.push(`/pagos?compromiso=${item.id}&volver=inicio`)
              }
            />
          ) : (
            <p key={item.id} className="border-b border-line py-4 text-subtle">
              {item.name} · Sin cuotas pendientes
            </p>
          );
        })}
      </div>
    );
  return (
    <div className="space-y-4">
      {commitments.map((item) => {
        const next = nextInstallment(item);
        return (
          <Panel key={item.id} variant="list" className="space-y-2">
            <div className="flex items-start gap-3">
              {next && (
                <DateBadge date={next.date} label={dateLabel(next.date)} />
              )}
              <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <Link
                    href={`/compromisos/${item.id}`}
                    className="inline-flex min-h-control items-center font-medium text-brand underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <p className="text-caption text-subtle">
                    {kindLabel(item)} ·{" "}
                    {hasInterest(item) ? "Con intereses" : "Sin intereses"}
                    {item.pinned ? " · Fijado" : ""}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-caption text-subtle">
                    {amountLabel(item)}
                  </p>
                  <p className="font-amount font-medium tabular-nums">
                    {formatMoney(commitmentAmount(item))}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <p className="text-caption text-subtle">
                  {next
                    ? `Próxima cuota · ${formatMoney(next.remainingCents)}`
                    : "Sin cuotas pendientes"}
                </p>
              </div>
              {(next ||
                hasInterest(item) ||
                item.kind === "saving" ||
                item.schedule?.mode === "recurring") && (
                <Link
                  href={`/pagos?compromiso=${item.id}&volver=compromisos`}
                  className={quietLink}
                  aria-label={`Registrar pago para ${item.name}`}
                >
                  Registrar pago →
                </Link>
              )}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
