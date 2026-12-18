"use client";
import { useDemo } from "./demo-provider";

/** Borradores de formularios: conservar entradas nunca confirma movimientos. */
export function useDemoForm<T extends object>(key: string, initial: T) {
  const { state, update } = useDemo();
  const stored = state.forms[key];
  const value =
    stored && typeof stored === "object"
      ? ({ ...initial, ...stored } as T)
      : initial;
  function change(patch: Partial<T>) {
    update((current) => ({
      ...current,
      forms: { ...current.forms, [key]: { ...value, ...patch } },
    }));
  }
  return [value, change] as const;
}
