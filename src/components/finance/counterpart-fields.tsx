import type { Counterpart } from "@/lib/demo-finance";
import { TextField } from "@/components/ui/text-field";

export function CounterpartFields({
  value,
  onChange,
}: {
  value: Counterpart;
  onChange: (patch: Partial<Counterpart>) => void;
}) {
  return (
    <>
      <TextField
        label="Nombre de la contraparte"
        value={value.name}
        required
        maxLength={80}
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <TextField
        label="Banco o medio de pago"
        value={value.bank}
        maxLength={80}
        onChange={(e) => onChange({ bank: e.target.value })}
      />
      <TextField
        label="Cuenta, referencia o instrucciones de pago"
        value={value.reference}
        required
        maxLength={300}
        onChange={(e) => onChange({ reference: e.target.value })}
      />
      <TextField
        label="Notas de la contraparte"
        value={value.notes}
        maxLength={300}
        onChange={(e) => onChange({ notes: e.target.value })}
      />
    </>
  );
}
