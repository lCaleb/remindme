/** Fecha civil: UTC evita cambiar de día al mostrarla en otro huso horario. */
export function DateBadge({ date, label }: { date: string; label: string }) {
  const value = new Date(`${date}T12:00:00Z`);
  if (
    !Number.isFinite(value.getTime()) ||
    value.toISOString().slice(0, 10) !== date
  )
    return null;
  const month = new Intl.DateTimeFormat("es-CO", {
    month: "short",
    timeZone: "UTC",
  })
    .format(value)
    .replace(/\.$/, "");
  return (
    <time
      dateTime={date}
      aria-label={label}
      className="relative z-10 flex min-h-date-badge w-date-badge shrink-0 flex-col items-center justify-center gap-1 rounded-action bg-secondary py-3"
    >
      <span className="text-caption uppercase text-subtle">{month}</span>
      <span className="font-amount text-date-day tabular-nums text-content">
        {date.slice(-2)}
      </span>
    </time>
  );
}
