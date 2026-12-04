import { useId, type ReactNode } from "react";

export const fieldClassName = "min-h-control w-full min-w-0 rounded-field border border-field bg-surface px-3 py-3 text-content disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-error";

type FieldProps = {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
};

export function Field({ id: providedId, label, hint, error, children }: FieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const descriptions = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block font-medium">{label}</label>
      {children({ id, "aria-describedby": descriptions || undefined, "aria-invalid": error ? true : undefined })}
      {hint && <p id={`${id}-hint`} className="text-caption text-subtle">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-caption text-error">{error}</p>}
    </div>
  );
}
