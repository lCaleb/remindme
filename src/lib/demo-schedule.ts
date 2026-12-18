import type { Commitment, Installment, PlannedBreakdown } from "./demo-finance";
import type { InstallmentPlan } from "./demo-installments";

export type Schedule = {
  unknownCount?: boolean;
  plannedBreakdown?: PlannedBreakdown;
  plan?: InstallmentPlan;
  mode: "once" | "explicit" | "recurring";
  start: string;
  end: string | null;
  days: number[];
  amountCents: number;
  exceptions: {
    date: string;
    skip: boolean;
    movedTo: string | null;
    amountCents: number | null;
  }[];
};

export function horizon(date: string, months = 12) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCMonth(value.getUTCMonth() + months, 1);
  return value.toISOString().slice(0, 10);
}

/** Genera proyección; conserva las aplicaciones ya confirmadas por ocurrencia. */
export function expandSchedule(
  commitment: Commitment,
  until: string,
): Commitment {
  const schedule = commitment.schedule;
  if (!schedule || schedule.mode !== "recurring") return commitment;
  if ((commitment.kind === "bank" || commitment.interestBearing) && commitment.capitalCents === 0) return commitment;
  const dates = new Set<string>();
  const from = new Date(`${schedule.start.slice(0, 7)}-01T12:00:00Z`);
  const stop = schedule.end && schedule.end < until ? schedule.end : until;
  for (
    let count = 0;
    count < 1200 && from.toISOString().slice(0, 10) <= stop;
    count++
  ) {
    const year = from.getUTCFullYear(),
      month = from.getUTCMonth();
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (const day of schedule.days) {
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
      if (date >= schedule.start && date <= stop) dates.add(date);
    }
    from.setUTCMonth(month + 1);
  }
  const rows: Installment[] = [];
  for (const date of dates) {
    const exception = schedule.exceptions.find((item) => item.date === date);
    const original = commitment.installments.find(
      (item) => (item.occurrence ?? item.date) === date,
    );
    if (original) {
      rows.push(original);
      continue;
    }
    if (exception?.skip) continue;
    const cents = exception?.amountCents ?? schedule.amountCents;
    rows.push({
      occurrence: date,
      date: exception?.movedTo ?? date,
      originalCents: cents,
      remainingCents: cents,
      plannedBreakdown:
        cents === schedule.amountCents ? schedule.plannedBreakdown : undefined,
    });
  }
  // No perder cuotas generadas antes de ampliar el horizonte.
  for (const row of commitment.installments)
    if (
      !rows.some(
        (item) =>
          (item.occurrence ?? item.date) === (row.occurrence ?? row.date),
      )
    )
      rows.push(row);
  return {
    ...commitment,
    installments: rows.sort((a, b) => a.date.localeCompare(b.date)),
  };
}
