import {
  dateLabel,
  validDate,
  type Installment,
  type PlannedBreakdown,
} from "@/lib/demo-finance";
import { formatMoney } from "@/lib/money";
import { Summary } from "@/components/ui/summary";

export function InstallmentSummary({
  rows,
  confirmed = false,
}: {
  rows: Installment[];
  confirmed?: boolean;
}) {
  const date = (value?: string) =>
    value && validDate(value) ? dateLabel(value) : "Por definir";
  const total = rows.reduce((sum, row) => sum + row.remainingCents, 0);
  const ranges: {
    from: number;
    to: number;
    amount: number;
    breakdown?: PlannedBreakdown;
  }[] = [];
  rows.forEach((row, index) => {
    const previous = ranges.at(-1);
    if (
      previous?.amount === row.remainingCents &&
      JSON.stringify(previous.breakdown) ===
        JSON.stringify(row.plannedBreakdown)
    )
      previous.to = index + 1;
    else
      ranges.push({
        from: index + 1,
        to: index + 1,
        amount: row.remainingCents,
        breakdown: row.plannedBreakdown,
      });
  });
  const rangeList = (items: typeof ranges) => (
    <ul className="space-y-3">
      {items.map((range) => (
        <li
          key={range.from}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
        >
          <span className="text-subtle">
            {range.from === range.to
              ? `Cuota ${range.from}`
              : `Cuotas ${range.from}–${range.to}`}
          </span>
          {range.breakdown && (
            <p className="basis-full text-caption text-subtle">
              Previsto: capital{" "}
              {range.breakdown.capitalCents === null
                ? "por definir"
                : formatMoney(range.breakdown.capitalCents)}{" "}
              · intereses{" "}
              {range.breakdown.interestCents === null
                ? "por definir"
                : formatMoney(range.breakdown.interestCents)}{" "}
              · cargos{" "}
              {range.breakdown.chargesCents === null
                ? "por definir"
                : formatMoney(range.breakdown.chargesCents)}{" "}
              por cuota.
            </p>
          )}
          <span className="font-amount">
            {range.amount === 0 && confirmed
              ? `${range.from === range.to ? "Cubierta" : "Cubiertas"} · $0`
              : `${formatMoney(range.amount)} c/u`}
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-3">
      {(ranges.length > 1 || ranges.some((range) => range.breakdown)) && (
        <section aria-label="Valores de las cuotas" className="space-y-3 pb-3">
          <h3 className="font-medium">
            {confirmed ? "Pendiente por cuota" : "Valores de las cuotas"}
          </h3>
          {rangeList(ranges.slice(0, 4))}
          {ranges.length > 4 && (
            <details>
              <summary className="min-h-control cursor-pointer py-3 text-brand">
                Ver los otros {ranges.length - 4} rangos
              </summary>
              {rangeList(ranges.slice(4))}
            </details>
          )}
        </section>
      )}
      <Summary
        label="Resumen de cuotas"
        items={[
          { label: "Número de cuotas", value: rows.length },
          { label: "Primera fecha", value: date(rows[0]?.date) },
          { label: "Última fecha", value: date(rows.at(-1)?.date) },
          { label: "Total pendiente", value: formatMoney(total) },
        ]}
      />
      <details>
        <summary className="min-h-control cursor-pointer py-3 text-brand">
          Ver detalle de {rows.length} cuotas
        </summary>
        <ol className="divide-y divide-line">
          {rows.map((row, index) => (
            <li
              key={index}
              className="flex flex-wrap items-baseline justify-between gap-2 py-3"
            >
              <span className="text-caption text-subtle">
                {index + 1} · {date(row.date)}
              </span>
              <span className="font-amount">
                {row.remainingCents === 0 && confirmed
                  ? "Cubierta · $0"
                  : formatMoney(row.remainingCents)}
              </span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
