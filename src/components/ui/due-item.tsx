import { formatMoney } from "@/lib/money";
import { Button } from "./button";

type DueItemProps = { name: string; dateLabel: string; amountCents: number; description?: string; onPay: () => void; disabled?: boolean };

export function DueItem({ name, dateLabel, amountCents, description, onPay, disabled }: DueItemProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
      <div className="min-w-0 flex-1 basis-40 space-y-1">
        <p className="font-medium">{name}</p>
        <p className="text-caption text-subtle">{dateLabel}{description ? ` · ${description}` : ""}</p>
      </div>
      <Button variant="quiet" onClick={onPay} disabled={disabled} aria-label={`Registrar pago de ${formatMoney(amountCents)} para ${name}`}>
        {formatMoney(amountCents)}
      </Button>
    </div>
  );
}
