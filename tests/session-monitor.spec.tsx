import { test, expect } from "@playwright/test";
import { watchSession } from "../src/lib/auth/session-monitor";
import { SESSION_CHANGED_KEY, SESSION_ENDED_EVENT } from "../src/lib/auth/session-policy";
import { renderToString } from "react-dom/server";
import { SessionVisibility } from "../src/components/auth/session-visibility";
import { Modal } from "../src/components/ui/modal";

let oldWindow: PropertyDescriptor | undefined, oldDocument: PropertyDescriptor | undefined;
let win: EventTarget, doc: EventTarget & { visibilityState: string }, tick: (() => void) | undefined;
let stop: (() => void) | undefined, changes: string[], ended: number;
const valid = () => Promise.resolve({ data: { user: { id: "owner-a" } } });
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
test.beforeEach(() => {
  oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window"); oldDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  win = new EventTarget(); doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  Object.assign(win, { setInterval(fn: () => void) { tick = fn; return 1; }, clearInterval() { tick = undefined; } });
  Object.defineProperty(globalThis, "window", { configurable: true, value: win }); Object.defineProperty(globalThis, "document", { configurable: true, value: doc });
  changes = []; ended = 0; stop = undefined;
});
test.afterEach(() => {
  stop?.();
  if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow); else Reflect.deleteProperty(globalThis, "window");
  if (oldDocument) Object.defineProperty(globalThis, "document", oldDocument); else Reflect.deleteProperty(globalThis, "document");
});
function start(readSession: Parameters<typeof watchSession>[0]["readSession"] = valid) { stop = watchSession({ userId: "owner-a", readSession, onState: status => changes.push(status), onEnded: () => { ended++; } }); }

test("el regreso por foco oculta antes de verificar y conserva una sola consulta en vuelo", async () => {
  let release!: (value: Awaited<ReturnType<typeof valid>>) => void, calls = 0;
  start(() => { calls++; return new Promise(resolve => { release = resolve; }); });
  expect(changes).toEqual(["checking"]);
  win.dispatchEvent(new Event("focus")); win.dispatchEvent(new Event("pageshow"));
  expect(calls).toBe(1);
  release(await valid()); await settle();
  expect(changes).not.toContain("ready"); expect(calls).toBe(2);
  release(await valid()); await settle();
  expect(changes.at(-1)).toBe("ready");
  win.dispatchEvent(new Event("focus"));
  expect(changes.at(-1)).toBe("checking");
});

for (const id of [null, "owner-b"]) test(`sesión revocada o de otro usuario (${id}) nunca vuelve a mostrar el contenido`, async () => {
  start(async () => ({ data: id ? { user: { id } } : null })); await settle();
  expect(ended).toBe(1); expect(changes).not.toContain("ready");
  win.dispatchEvent(new Event("focus")); tick?.(); await settle(); expect(ended).toBe(1);
});

for (const type of ["storage", SESSION_ENDED_EVENT]) test(`cierre ${type} descarta una comprobación que responde tarde`, async () => {
  let release!: (value: Awaited<ReturnType<typeof valid>>) => void;
  start(() => new Promise(resolve => { release = resolve; }));
  win.dispatchEvent(Object.assign(new Event(type), { key: SESSION_CHANGED_KEY }));
  release(await valid()); await settle();
  expect(ended).toBe(1); expect(changes).not.toContain("ready");
});

test("fallo transitorio mantiene privado el contenido y permite recuperarse al volver", async () => {
  let calls = 0;
  start(async () => { if (++calls === 1) throw new Error("Network"); return valid(); });
  await settle(); expect(changes.at(-1)).toBe("failed"); expect(ended).toBe(0);
  win.dispatchEvent(new Event("focus")); await settle();
  expect(changes.at(-1)).toBe("ready"); expect(calls).toBe(2);
});

test("ocultar/reabrir y regreso desde caché revalidan; el temporizador no consulta estando oculta", async () => {
  let calls = 0; start(async () => { calls++; return valid(); }); await settle();
  doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange")); tick?.(); await settle();
  expect(calls).toBe(1); expect(changes.at(-1)).toBe("checking");
  doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange")); await settle();
  expect(calls).toBe(2); expect(changes.at(-1)).toBe("ready");
  win.dispatchEvent(new Event("pagehide")); expect(changes.at(-1)).toBe("checking");
  win.dispatchEvent(new Event("pageshow")); await settle(); expect(calls).toBe(3);
});

test("desmontar elimina eventos/temporizador y una respuesta tardía no cambia la pantalla", async () => {
  let release!: (value: Awaited<ReturnType<typeof valid>>) => void;
  start(() => new Promise(resolve => { release = resolve; }));
  stop!(); expect(tick).toBeUndefined();
  release(await valid()); win.dispatchEvent(new Event("focus")); await settle();
  expect(changes).toEqual(["checking"]); expect(ended).toBe(0);
});

test("una sesión no verificada tampoco renderiza el contenido privado del modal en un portal", () => {
  const markup = renderToString(<SessionVisibility.Provider value={false}><Modal title="Dato privado" onClose={() => {}}>Referencia privada</Modal></SessionVisibility.Provider>);
  expect(markup).toBe("");
});
