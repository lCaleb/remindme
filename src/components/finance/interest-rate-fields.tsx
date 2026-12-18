"use client";
import { TextField } from "@/components/ui/text-field";
import { SelectField } from "@/components/ui/select-field";
import type { InterestRate } from "@/lib/commitment-interest";
import { useState } from "react";

export function InterestRateFields({ value, onChange }: { value: InterestRate; onChange: (rate: InterestRate) => void }) {
  const [input, setInput] = useState(value.percent === null ? "" : String(value.percent).replace(".", ","));
  return <div className="space-y-4">
    <TextField label="Tasa de interés (%)" type="text" inputMode="decimal"
      value={input}
      hint="Vacía si aún no la conoces. 0 significa que no cobra intereses."
      onChange={e => {
        const input = e.target.value.trim().replace(",", ".");
        if (input === "" || /^\d+(\.\d{0,6})?$/.test(input)) {
          setInput(e.target.value);
          onChange({ ...value, percent: input === "" ? null : Number(input) });
        }
      }} />
    <SelectField label="Periodo de la tasa" value={value.period}
      options={[{ value: "monthly", label: "Mensual efectiva" }, { value: "annual", label: "Efectiva anual (E. A.)" }]}
      onValueChange={period => onChange({ ...value, period: period as InterestRate["period"] })} />
    <TextField label="Aplica desde" type="date" required value={value.effectiveFrom}
      onChange={e => onChange({ ...value, effectiveFrom: e.target.value })} />
    <p className="text-caption text-subtle">El interés se estima sobre el capital desde esta fecha. Conversión E. A. a mensual equivalente; mes comercial de 30 días, sin capitalizar intereses. El banco puede usar otra liquidación.</p>
  </div>;
}
