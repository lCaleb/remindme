"use client";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/finance/demo-provider";
import { quietLink } from "@/components/finance/finance-workspace";
import { Button } from "@/components/ui/button";
import { dateLabel, localToday } from "@/lib/demo-finance";
import { expandSchedule } from "@/lib/demo-schedule";
import { formatMoney } from "@/lib/money";

export default function CalendarPage() {
  const { state } = useDemo();
  const [month, setMonth] = useState(() => localToday().slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const first = new Date(`${month}-01T12:00:00Z`);
  const year = first.getUTCFullYear(),
    m = first.getUTCMonth();
  const days = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
  const end = `${month}-${days}`;
  const events = state.commitments
    .flatMap((c) =>
      expandSchedule(c, end).installments.map((row) => ({
        ...row,
        commitmentId: c.id,
        name: c.name,
      })),
    )
    .filter((row) => row.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));
  const move = (delta: number) => {
    const next = new Date(Date.UTC(year, m + delta, 1, 12));
    setMonth(next.toISOString().slice(0, 7));
    setSelected(null);
  };
  return (
    <>
      <Link href="/compromisos" className={quietLink}>
        ← Compromisos
      </Link>
      <h1 className="font-title text-title">Tu calendario.</h1>
      <p className="text-subtle">
        Las cuotas cubiertas siguen visibles en $0. Reservas y borradores no las
        cubren.
      </p>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="quiet"
          aria-label="Mes anterior"
          onClick={() => move(-1)}
        >
          ←
        </Button>
        <h2 className="font-subtitle text-subtitle font-medium">
          {first.toLocaleDateString("es-CO", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </h2>
        <Button
          variant="quiet"
          aria-label="Mes siguiente"
          onClick={() => move(1)}
        >
          →
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1" aria-label="Días del mes">
        {["L", "M", "X", "J", "V", "S", "D"].map((d, i) => (
          <p
            key={i}
            className="py-2 text-center text-caption text-subtle"
            aria-hidden="true"
          >
            {d}
          </p>
        ))}
        {Array.from({ length: (first.getUTCDay() + 6) % 7 }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`,
            count = events.filter((e) => e.date === date).length;
          return (
            <button
              key={date}
              type="button"
              aria-label={`${dateLabel(date)}, ${count} compromisos`}
              aria-pressed={selected === date}
              className={`flex min-h-nav-item min-w-0 flex-col items-center justify-center rounded-field border border-line ${selected === date ? "bg-brand text-on-brand" : "bg-surface text-content"}`}
              onClick={() => setSelected(selected === date ? null : date)}
            >
              <span>{i + 1}</span>
              <span className="text-caption">{count ? `${count} ·` : ""}</span>
            </button>
          );
        })}
      </div>
      {selected && (
        <Button variant="quiet" onClick={() => setSelected(null)}>
          Mostrar todo el mes
        </Button>
      )}
      <section className="space-y-3" aria-label="Agenda del mes">
        {events.filter((e) => !selected || e.date === selected).length ===
          0 && (
          <p className="text-subtle">
            No hay cuotas programadas para esta selección.
          </p>
        )}
        {events
          .filter((e) => !selected || e.date === selected)
          .map((event, index) => (
            <div
              key={`${event.commitmentId}-${event.date}-${index}`}
              className="space-y-1 border-b border-line py-3"
            >
              <Link
                href={`/compromisos/${event.commitmentId}`}
                className={quietLink}
              >
                {event.name}
              </Link>
              <p>
                {dateLabel(event.date)} ·{" "}
                {event.remainingCents === 0
                  ? "Cubierta · $0"
                  : formatMoney(event.remainingCents)}
              </p>
            </div>
          ))}
      </section>
    </>
  );
}
