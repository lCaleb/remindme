import type { InputHTMLAttributes } from "react";
import { Field, fieldClassName } from "./field";

export function TextField({
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      {(accessibility) => (
        <input
          {...props}
          {...accessibility}
          className={`${fieldClassName} text-base lg:text-body`}
        />
      )}
    </Field>
  );
}
