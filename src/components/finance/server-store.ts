import { emptyFinance } from "@/lib/empty-finance";
import { commandFor, stableJson, type FinanceCommand } from "@/lib/finance-command";
import { encodeFinance, decodeFinance } from "@/lib/finance-wire";
import type { DemoState } from "@/lib/demo-finance";
import { SESSION_USER_HEADER, SESSION_CHANGED_KEY, SESSION_ENDED_EVENT } from "@/lib/auth/session-policy";

export type FinanceSnapshot = { userId?: string; state: DemoState; ready: boolean; blocked: boolean; error: string | null; pending: boolean; saving: boolean; remote: boolean; uncertain?: boolean; draftStatus?: "saved" | "unsaved" };
export function createServerStore(userId: string) {
  if (!userId) throw new Error("Falta la identidad del espacio financiero.");
  const server: FinanceSnapshot = { userId, state: emptyFinance(), ready: false, blocked: false, error: null, pending: false, saving: false, remote: true };
  let snapshot = server;
  let version = 0;
  let generation = 0;
  let dirty = false;
  let conflict = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let draining: Promise<boolean> | undefined;
  let loading: Promise<void> | undefined;
  let loaded = false;
  let active = false;
  let ended = false;
  let pauseAutosave = false;
  let retry: { key: string; id: string; expectedVersion: number; command: FinanceCommand } | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(fn => fn());
  function endSession() {
    if (ended) return;
    ended = true;
    generation++; conflict = true; dirty = false; retry = undefined; loaded = false;
    if (timer) clearTimeout(timer);
    snapshot = { ...server, state: emptyFinance(), ready: true, blocked: true, error: "Tu sesión cambió. Vuelve a entrar." };
    emit();
    window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
    window.location.replace("/auth/sign-in");
  }
  async function request(command?: FinanceCommand) {
    if (ended) throw new Error("Tu sesión terminó. Vuelve a entrar.");
    const key = command ? stableJson(command) : "";
    const envelope = command ? (retry?.key === key ? retry : { key, id: crypto.randomUUID(), expectedVersion: version, command }) : undefined;
    if (envelope) retry = envelope;
    const ambiguous = () => {
      if (command?.action === "working") {
        pauseAutosave = true;
        return new Error("Cambios del borrador sin confirmar. Mantén esta ventana abierta para reintentar.");
      }
      snapshot = { ...snapshot, uncertain: true };
      return new Error("No pudimos confirmar si se guardó. Revisa el historial antes de repetir la operación.");
    };
    let response: Response;
    // Retrying the same immutable envelope is safe if the first response was lost.
    try { response = await fetch("/api/finance", { method: envelope ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(15000), headers: { [SESSION_USER_HEADER]: userId, ...(envelope ? { "Content-Type": "application/json" } : {}) }, body: envelope ? JSON.stringify(encodeFinance({ id: envelope.id, expectedVersion: envelope.expectedVersion, command: envelope.command })) : undefined }); }
    catch { throw ended ? new Error("Tu sesión terminó. Vuelve a entrar.") : ambiguous(); }
    if (ended) throw new Error("Tu sesión terminó. Vuelve a entrar.");
    if (response.status === 401) { endSession(); throw new Error("Tu sesión terminó. Vuelve a entrar."); }
    if (!response.ok) {
      if (response.status >= 500 || response.status === 408) throw ambiguous();
      const body = await response.json().catch(() => ({}));
      if (response.status === 409) conflict = true;
      else if (response.status < 500) {
        retry = undefined;
        snapshot = { ...snapshot, uncertain: false };
      }
      throw new Error(body.error || "No se pudo guardar. Vuelve a intentarlo.");
    }
    let result: { version: number; state: DemoState };
    try { result = decodeFinance(await response.json()); }
    catch { throw ended ? new Error("Tu sesión terminó. Vuelve a entrar.") : ambiguous(); }
    if (ended) throw new Error("Tu sesión terminó. Vuelve a entrar.");
    version = result.version;
    retry = undefined;
    return result.state;
  }
  async function performLoad() {
    const stamp = generation;
    const previousVersion = version;
    try {
      let response: Response | undefined;
      // Reads may recover from a brief service/network outage. Never replay a financial POST here.
      for (let attempt = 0; attempt < 3; attempt++) {
        if (generation !== stamp || active || dirty || previousVersion !== version) return;
        try { response = await fetch("/api/finance", { cache: "no-store", headers: { [SESSION_USER_HEADER]: userId }, signal: AbortSignal.timeout(15000) }); }
        catch {
          if (attempt === 2) throw new Error("No pudimos conectar para consultar tus datos. Vuelve a intentarlo.");
          response = undefined;
        }
        if (response && ![408, 502, 503, 504].includes(response.status)) break;
        if (attempt < 2) {
          await response?.body?.cancel();
          await new Promise(resolve => setTimeout(resolve, attempt === 0 ? 250 : 750));
        }
      }
      if (!response) throw new Error("No pudimos consultar tus datos. Vuelve a intentarlo.");
      if (response.status === 401) { endSession(); return; }
      if (generation !== stamp || active || dirty || previousVersion !== version) return;
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const reference = typeof body.reference === "string" && /^[0-9a-f-]{36}$/i.test(body.reference) ? ` Referencia: ${body.reference}.` : "";
        throw new Error(`No pudimos consultar tus datos. Vuelve a intentarlo.${reference}`);
      }
      const result = decodeFinance<{ version: number; state: DemoState }>(await response.json());
      if (generation !== stamp || active || dirty || previousVersion !== version) return;
      version = result.version;
      loaded = true;
      const confirmedPayment = retry?.command.action === "confirmPayment" &&
        result.state.records.some(record => record.id === snapshot.state.draft?.id);
      if (confirmedPayment) retry = undefined;
      snapshot = {
        ...snapshot,
        state: result.state,
        ready: true,
        blocked: false,
        uncertain: confirmedPayment ? false : snapshot.uncertain,
        error: snapshot.uncertain && !confirmedPayment ? snapshot.error : null,
      };
    }
    catch (error) {
      if (generation !== stamp || active || dirty || previousVersion !== version) return;
      snapshot = { ...snapshot, ready: true, blocked: !loaded, error: (error as Error).message };
    }
    emit();
  }
  function load() {
    if (ended) return Promise.resolve();
    if (!loading) loading = performLoad().finally(() => { loading = undefined; });
    return loading;
  }
  function flush(): Promise<boolean> {
    if (timer) clearTimeout(timer);
    if (draining) return draining;
    draining = (async () => {
      while (dirty && !conflict) {
        const stamp = generation;
        const working = { forms: snapshot.state.forms, draft: snapshot.state.draft };
        snapshot = { ...snapshot, saving: true }; emit();
        try {
          const state = await request({ action: "working", args: [working] });
          const currentWorking = { forms: snapshot.state.forms, draft: snapshot.state.draft };
          dirty = stamp !== generation;
          snapshot = { ...snapshot, state: dirty ? { ...state, ...currentWorking } : state, error: null, draftStatus: dirty ? "unsaved" : "saved" };
        } catch (error) {
          snapshot = { ...snapshot, error: (error as Error).message, saving: false }; emit(); return false;
        }
      }
      snapshot = { ...snapshot, saving: false }; emit();
      return !conflict;
    })().finally(() => { draining = undefined; });
    return draining;
  }
  const onFocus = () => { if (dirty && !pauseAutosave) void flush(); else if (!active && !draining && !conflict) void load(); };
  const onVisibility = () => { if (document.visibilityState === "hidden") { if (dirty && !pauseAutosave) void flush(); } else onFocus(); };
  const onOffline = () => {
    if (timer) clearTimeout(timer);
    if (dirty) {
      pauseAutosave = true;
      snapshot = { ...snapshot, saving: false, draftStatus: "unsaved" };
      emit();
    }
  };
  const onStorage = (event: StorageEvent) => { if (event.key === SESSION_CHANGED_KEY) endSession(); };
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => server,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) { void load(); window.addEventListener("focus", onFocus); window.addEventListener("online", onFocus); window.addEventListener("offline", onOffline); window.addEventListener("storage", onStorage); window.addEventListener(SESSION_ENDED_EVENT, endSession); document.addEventListener("visibilitychange", onVisibility); }
      return () => { listeners.delete(listener); if (!listeners.size) { window.removeEventListener("focus", onFocus); window.removeEventListener("online", onFocus); window.removeEventListener("offline", onOffline); window.removeEventListener("storage", onStorage); window.removeEventListener(SESSION_ENDED_EVENT, endSession); document.removeEventListener("visibilitychange", onVisibility); if (timer) clearTimeout(timer); if (dirty && !pauseAutosave) void flush(); } };
    },
    retryDraft: () => { if (!conflict && !ended && !active) { pauseAutosave = false; void flush(); } },
    update: async (change: (state: DemoState) => DemoState): Promise<boolean> => {
      if (!snapshot.ready || snapshot.blocked || active || conflict) return false;
      try {
        const current = snapshot.state;
        const next = change(current);
        const command = commandFor(next);
        if (snapshot.uncertain && (!command || stableJson(command) !== retry?.key)) {
          throw new Error("Revisa el historial antes de iniciar otra operación. Si quieres reintentar, vuelve al mismo registro.");
        }
        if (!command) {
          const base={...current};
          delete (base as Partial<DemoState>).forms; delete (base as Partial<DemoState>).draft;
          const { forms, draft, ...proposed } = next;
          if (stableJson(base) !== stableJson(proposed)) throw new Error("Esta operación debe confirmarse con el servidor.");
          if (stableJson({ forms, draft }) === stableJson({ forms: current.forms, draft: current.draft })) return true;
          snapshot = { ...snapshot, state: next, saving: !pauseAutosave, draftStatus: "unsaved", error: null }; dirty = true; generation++; emit();
          if (timer) clearTimeout(timer);
          if (!pauseAutosave) timer = setTimeout(() => { void flush(); }, 450);
          return true;
        }
        active = true;
        generation++;
        snapshot = { ...snapshot, pending: true, error: null }; emit();
        if (!await flush()) return false;
        const state = await request(command);
        snapshot = { ...snapshot, state, error: null, uncertain: false, draftStatus: undefined };
        return true;
      } catch (error) { snapshot = { ...snapshot, error: (error as Error).message }; return false; }
      finally { active = false; snapshot = { ...snapshot, pending: false }; emit(); }
    },
  };
}
