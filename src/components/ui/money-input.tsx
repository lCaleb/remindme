"use client";

import { useState, type InputHTMLAttributes } from "react";
import { formatMoney, parseMoney } from "@/lib/money";
import { Field, fieldClassName } from "./field";

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "onFocus" | "onBlur" | "className"> & {
  label: string;
  valueCents: number | null;
  suggestedCents?: number;
  onValueChange: (value: number | null) => void;
  hint?: string;
  error?: string;
};

export function MoneyInput({ label, valueCents, suggestedCents, onValueChange, hint, error, id, ...props }: MoneyInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const message = invalid ? "Usa un importe positivo, con coma para los centavos (ejemplo: 750000,50)." : error;
  return (
    <Field id={id} label={label} hint={hint} error={message}>
      {(accessibility) => (
        <input {...props} {...accessibility} type="text" inputMode="decimal" autoComplete="off"
          className={`${fieldClassName} font-amount text-money-input tabular-nums`}
          value={draft ?? (valueCents === null ? "" : formatMoney(valueCents))}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const text = event.target.value;
            setDraft(text);
            const parsed = parseMoney(text);
            setInvalid(!parsed.valid);
            // Un texto inválido no permite confirmar con el importe anterior.
            onValueChange(parsed.valid ? parsed.cents : null);
          }}
          onBlur={() => {
            const parsed = parseMoney(draft ?? (valueCents === null ? "" : formatMoney(valueCents)));
            if (!parsed.valid) { setInvalid(true); return; }
            if (parsed.cents === null && suggestedCents !== undefined) onValueChange(suggestedCents);
            setInvalid(false);
            setDraft(null);
          }} />
      )}
    </Field>
  );
}
