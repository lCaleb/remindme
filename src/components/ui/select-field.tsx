"use client";

import * as Select from "@radix-ui/react-select";
import { useCallback, useContext, useRef, useState } from "react";
import { PortalContainer } from "./portal-container";
import { SessionVisibility } from "@/components/auth/session-visibility";
import { createPortal } from "react-dom";
import { inertOutside } from "@/lib/inert-outside";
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

export function SelectField({
  id,
  label,
  hint,
  error,
  options,
  value,
  onValueChange,
  name,
  disabled,
  required,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const sessionVisible = useContext(SessionVisibility);
  const portalContainer = useContext(PortalContainer);
  const dismissSurface = useRef<HTMLDivElement>(null);
  // Mantener la zona de cierre operable mientras el resto de la página queda inerte.
  const isolateMenu = useCallback((element: HTMLDivElement | null) => {
    if (element?.isConnected)
      return inertOutside(
        dismissSurface.current ? [element, dismissSurface.current] : [element],
      );
  }, []);
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(accessibility) => (
        <Select.Root
          open={open && sessionVisible}
          onOpenChange={setOpen}
          value={value}
          onValueChange={onValueChange}
          name={name}
          disabled={disabled}
          required={required}
        >
          <Select.Trigger
            {...accessibility}
            className={`${fieldClassName} flex items-center justify-between gap-3 text-left text-base`}
          >
            <span className="min-w-0 flex-1 truncate">
              <Select.Value placeholder="Selecciona una opción" />
            </span>
            <Select.Icon asChild>
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-subtle"
              />
            </Select.Icon>
          </Select.Trigger>
          {open && sessionVisible &&
            createPortal(
              <div
                ref={dismissSurface}
                data-select-dismiss=""
                aria-hidden="true"
                className="pointer-events-auto fixed inset-0 z-40 bg-canvas/60"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                }}
              />,
              portalContainer ?? document.body,
            )}
          <Select.Portal container={portalContainer ?? undefined}>
            <Select.Content
              ref={isolateMenu}
              position="popper"
              sideOffset={6}
              collisionPadding={12}
              onPointerDownOutside={(event) => {
                if (
                  event.detail.originalEvent.target === dismissSurface.current
                )
                  event.preventDefault();
              }}
              className="z-50 w-select-trigger max-h-select-menu max-w-full overflow-hidden rounded-field border border-field bg-surface font-body text-base text-content shadow-ambient motion-safe:animate-select-enter"
            >
              <Select.ScrollUpButton className="hidden min-h-control shrink-0 items-center justify-center sm:flex">
                <ChevronUp aria-hidden="true" className="size-4" />
              </Select.ScrollUpButton>
              <Select.Viewport className="min-h-0 flex-1 touch-pan-y overscroll-contain p-1">
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    className="relative flex min-h-12 cursor-pointer items-center gap-3 rounded-field py-3 pl-9 pr-3 text-base outline-none sm:min-h-control sm:text-body data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-secondary data-highlighted:text-content data-[state=checked]:text-brand"
                  >
                    <Select.ItemIndicator className="absolute left-3">
                      <Check aria-hidden="true" className="size-4" />
                    </Select.ItemIndicator>
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
              <Select.ScrollDownButton className="hidden min-h-control shrink-0 items-center justify-center sm:flex">
                <ChevronDown aria-hidden="true" className="size-4" />
              </Select.ScrollDownButton>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
    </Field>
  );
}
