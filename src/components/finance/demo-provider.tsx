"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEMO_KEY,
  restoreDemo,
  type DemoState,
} from "@/lib/demo-finance";
import { emptyFinance } from "@/lib/empty-finance";
import { createServerStore, type FinanceSnapshot } from "./server-store";

type Snapshot = FinanceSnapshot;
function createStore(storageKey: string) {
  const server: Snapshot = {
    state: emptyFinance(),
    ready: false,
    error: null,
    blocked: false,
    pending: false,
    saving: false,
    remote: false,
  };
  let snapshot = server;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const read = () => {
    try {
      const saved = localStorage.getItem(storageKey);
      snapshot = {
        ...snapshot,
        state: saved ? restoreDemo(saved) : emptyFinance(),
        ready: true,
        error: null,
        blocked: false,
      };
    } catch {
      snapshot = {
        ...snapshot,
        ready: true,
        blocked: true,
        error:
          "No pudimos leer los datos del navegador. No se sobrescribieron.",
      };
    }
    emit();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) read();
  };
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => server,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        read();
        window.addEventListener("storage", onStorage);
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", onStorage);
      };
    },
    update: async (change: (state: DemoState) => DemoState) => {
      if (!snapshot.ready || snapshot.blocked) return false;
      try {
        // Releer antes de escribir evita confirmar con un saldo viejo de otra pestaña.
        const saved = localStorage.getItem(storageKey);
        const current = saved ? restoreDemo(saved) : snapshot.state;
        const state = change(current);
        localStorage.setItem(storageKey, JSON.stringify(state));
        snapshot = { ...snapshot, state, ready: true, error: null, blocked: false };
        emit();
        return true;
      } catch (error) {
        snapshot = {
          ...snapshot,
          error:
            error instanceof Error
              ? error.message
              : "No se pudo guardar. Conserva esta pantalla e inténtalo de nuevo.",
        };
        emit();
        return false;
      }
    },
  };
}

const DemoContext = createContext<ReturnType<typeof createStore> | ReturnType<typeof createServerStore> | null>(null);
export function DemoProvider({ children, storageKey = DEMO_KEY, remote = false, userId }: { children: ReactNode; storageKey?: string; remote?: boolean; userId?: string }) {
  const [store] = useState(() => remote ? createServerStore(userId ?? "") : createStore(storageKey));
  return <DemoContext.Provider value={store}>{children}</DemoContext.Provider>;
}
export function useDemo() {
  const store = useContext(DemoContext);
  if (!store)
    throw new Error("Las pantallas necesitan el proveedor financiero.");
  return {
    ...useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      store.getServerSnapshot,
    ),
    update: store.update,
    retryDraft: "retryDraft" in store ? store.retryDraft : undefined,
  };
}
