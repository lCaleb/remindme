"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
} from "react";
import {
  formatMoney,
  formatMoneyInput,
  type MoneyInputFormat,
} from "@/lib/money";
import { Field, fieldClassName } from "./field";

type MoneyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | "value"
  | "defaultValue"
  | "onChange"
  | "type"
  | "inputMode"
  | "onFocus"
  | "onBlur"
  | "className"
> & {
  label: string;
  valueCents: number | null;
  suggestedCents?: number;
  onValueChange: (value: number | null) => void;
  hint?: string;
  error?: string;
};

export function MoneyInput({
  label,
  valueCents,
  suggestedCents,
  onValueChange,
  hint,
  error,
  id,
  ...props
}: MoneyInputProps) {
  const [draft, setDraft] = useState<MoneyInputFormat | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const display =
    draft?.text ?? (valueCents === null ? "" : formatMoney(valueCents));
  useLayoutEffect(() => {
    if (draft && input.current === document.activeElement)
      input.current?.setSelectionRange(
        draft.selectionStart,
        draft.selectionEnd,
      );
  }, [draft]);
  const [invalid, setInvalid] = useState(false);
  const message = invalid
    ? "Usa un importe positivo, con coma para los centavos (ejemplo: 750000,50)."
    : error;
  return (
    <Field id={id} label={label} hint={hint} error={message}>
      {(accessibility) => (
        <input
          ref={input}
          {...props}
          {...accessibility}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`${fieldClassName} font-amount text-money-input tabular-nums`}
          value={display}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const element = event.currentTarget;
            const native = event.nativeEvent as InputEvent;
            const parsed = formatMoneyInput(
              element.value,
              element.selectionStart ?? element.value.length,
              element.selectionEnd ?? element.value.length,
              {
                previousText: display,
                inputType: native.inputType,
                data: native.data,
              },
            );
            setDraft(parsed);
            event.currentTarget.setCustomValidity(
              parsed.valid ? "" : "Revisa el formato del importe.",
            );
            setInvalid(!parsed.valid);
            // Un texto inválido no permite confirmar con el importe anterior.
            onValueChange(parsed.valid ? parsed.cents : null);
          }}
          onBlur={() => {
            const parsed = formatMoneyInput(display);
            if (!parsed.valid) {
              setInvalid(true);
              return;
            }
            if (parsed.cents === null && suggestedCents !== undefined)
              onValueChange(suggestedCents);
            setInvalid(false);
            setDraft(null);
          }}
        />
      )}
    </Field>
  );
}
