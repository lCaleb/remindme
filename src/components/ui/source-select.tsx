"use client";

import { formatMoney } from "@/lib/money";
import { SelectField, type SelectFieldProps } from "./select-field";

export type PaymentSource = { id: string; name: string; balanceCents: number };
type SourceSelectProps = Omit<SelectFieldProps, "options" | "label"> & {
  sources: PaymentSource[];
  label?: string;
  allowWithoutSource?: boolean;
};

export function SourceSelect({ sources, label = "¿De dónde salió?", allowWithoutSource = true, ...props }: SourceSelectProps) {
  const options = sources.map((source) => ({ value: source.id, label: `${source.name} · ${formatMoney(source.balanceCents)}` }));
  if (allowWithoutSource) options.push({ value: "none", label: "Sin descontar de mis saldos" });
  return (
    <SelectField {...props} label={label} options={options} />
  );
}
