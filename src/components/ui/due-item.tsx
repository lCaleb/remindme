import { formatMoney } from "@/lib/money";
import { DateBadge } from "./date-badge";

type DueItemProps = {
  name: string;
  dateLabel: string;
  date?: string;
  connected?: boolean;
  amountCents: number;
  description?: string;
  onPay: () => void;
  disabled?: boolean;
};

export function DueItem({
  name,
  dateLabel,
  date,
  connected = false,
  amountCents,
  description,
  onPay,
  disabled,
}: DueItemProps) {
  return (
    <button
      type="button"
      onClick={onPay}
      disabled={disabled}
      aria-label={`Registrar pago de ${formatMoney(amountCents)} para ${name}`}
      className={`relative flex w-full items-stretch gap-3 rounded-field py-4 text-left hover:bg-secondary/30 disabled:cursor-not-allowed disabled:opacity-50 ${date ? "" : "border-b border-line"}`}
    >
      {date && (
        <span className="relative flex w-date-badge shrink-0 items-start justify-center">
          {connected && (
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-date-badge -bottom-date-connector w-px -translate-x-1/2 bg-line"
            />
          )}
          <DateBadge date={date} label={dateLabel} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="min-w-0 flex-1 basis-40 space-y-1">
          <span className="block font-medium">{name}</span>
          <span className="block text-caption text-subtle">
            {dateLabel}
            {description ? ` · ${description}` : ""}
          </span>
        </span>
        <span className="inline-flex min-h-control items-center justify-center px-4 py-3 font-medium text-brand">
          {formatMoney(amountCents)}
        </span>
      </span>
    </button>
  );
}
