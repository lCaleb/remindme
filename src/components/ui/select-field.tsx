"use client";

import * as Select from "@radix-ui/react-select";
import { useCallback } from "react";
import { inertOthers } from "aria-hidden";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Field, fieldClassName } from "./field";

export type SelectFieldProps = {
  id?: string;
  name?: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
  hint?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
};

export function SelectField({ id, label, hint, error, options, value, onValueChange, name, disabled, required }: SelectFieldProps) {
  // Radix contiene el foco; inert también impide enfocar el fondo oculto.
  const isolateMenu = useCallback((element: HTMLDivElement | null) => {
    if (element) return inertOthers(element);
  }, []);
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(accessibility) => (
        <Select.Root value={value} onValueChange={onValueChange} name={name} disabled={disabled} required={required}>
          <Select.Trigger {...accessibility} className={`${fieldClassName} flex items-center justify-between gap-3 text-left text-base`}>
            <span className="min-w-0 flex-1 truncate"><Select.Value placeholder="Selecciona una opción" /></span>
            <Select.Icon asChild><ChevronDown aria-hidden="true" className="size-4 shrink-0 text-subtle" /></Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content ref={isolateMenu} position="popper" sideOffset={6} collisionPadding={12} className="z-50 w-select-trigger max-w-full overflow-hidden rounded-field border border-field bg-surface font-body text-base text-content shadow-ambient motion-safe:animate-confirm-enter">
              <Select.ScrollUpButton className="flex min-h-control items-center justify-center"><ChevronUp aria-hidden="true" className="size-4" /></Select.ScrollUpButton>
              <Select.Viewport className="max-h-select-menu p-1">
                {options.map((option) => (
                  <Select.Item key={option.value} value={option.value} disabled={option.disabled} className="relative flex min-h-control cursor-pointer items-center gap-3 rounded-field py-3 pl-9 pr-3 text-body outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-secondary data-highlighted:text-content data-[state=checked]:text-brand">
                    <Select.ItemIndicator className="absolute left-3"><Check aria-hidden="true" className="size-4" /></Select.ItemIndicator>
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
              <Select.ScrollDownButton className="flex min-h-control items-center justify-center"><ChevronDown aria-hidden="true" className="size-4" /></Select.ScrollDownButton>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
    </Field>
  );
}
