import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createServerStore } from "../src/components/finance/server-store";
import { emptyFinance } from "../src/lib/empty-finance";
import { saveAccount, saveCommitment } from "../src/lib/demo-operations";
import { confirmPayment, localToday, newDraft } from "../src/lib/demo-finance";
import { applyFinanceCommand } from "../src/lib/server/finance-commands";
import { encodeFinance,decodeFinance } from "../src/lib/finance-wire";
import type { FinanceEnvelope } from "../src/lib/server/finance-commands";
import { SESSION_CHANGED_KEY, SESSION_ENDED_EVENT } from "../src/lib/auth/session-policy";

let originalFetch: typeof fetch;
let oldWindow: PropertyDescriptor | undefined, oldDocument: PropertyDescriptor | undefined;
let store: ReturnType<typeof createServerStore>, unsubscribe: () => void;
let commands: FinanceEnvelope[], state: ReturnType<typeof emptyFinance>, version: number;
let waitPost: (()=>Promise<void>) | undefined, loseResponse: boolean;
let focus: (() => void) | undefined;
let windowEvents: Map<string, EventListener>;
test.beforeEach(async () => {
  oldWindow=Object.getOwnPropertyDescriptor(globalThis,"window");oldDocument=Object.getOwnPropertyDescriptor(globalThis,"document");originalFetch=globalThis.fetch;
  focus=undefined;
  windowEvents = new Map();
  Object.defineProperty(globalThis,"window",{configurable:true,value:{addEventListener(name: string, handler: EventListener){windowEvents.set(name,handler);if(name === "focus")focus=()=>handler(new Event("focus"));},removeEventListener(name: string){windowEvents.delete(name);},dispatchEvent(event: Event){windowEvents.get(event.type)?.(event);return true;},location:{replace(){}}}});
  Object.defineProperty(globalThis,"document",{configurable:true,value:{addEventListener(){},removeEventListener(){},visibilityState:"visible"}});
  state=emptyFinance();version=0;commands=[];waitPost=undefined;loseResponse=false;
  const receipts=new Map<string,{state:typeof state;version:number}>();
  globalThis.fetch=async (_url,init) => {
    if(init?.method==="POST"){
      if(waitPost)await waitPost();
      const envelope=decodeFinance<FinanceEnvelope>(JSON.parse(String(init.body)));commands.push(envelope);
      if(!receipts.has(envelope.id)){
        if(envelope.expectedVersion!==version)return Response.json({error:"Conflicto"},{status:409});
        state=applyFinanceCommand(state,envelope.command);version++;receipts.set(envelope.id,{state,version});
      }
      if(loseResponse){loseResponse=false;throw new TypeError("Network lost after commit");}
    }
    return Response.json(encodeFinance({state,version}));
  };
  store=createServerStore("test-user");unsubscribe=store.subscribe(()=>{});
  await expect.poll(()=>store.getSnapshot().ready).toBe(true);
});
test.afterEach(()=>{
  unsubscribe();globalThis.fetch=originalFetch;
  if(oldWindow)Object.defineProperty(globalThis,"window",oldWindow);else Reflect.deleteProperty(globalThis,"window");
  if(oldDocument)Object.defineProperty(globalThis,"document",oldDocument);else Reflect.deleteProperty(globalThis,"document");
});

test("no muestra éxito financiero antes de la respuesta y rechaza cambios sin comando",async()=>{
  let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});waitPost=()=>gate;
  const account={id:randomUUID(),name:"Cuenta propia",kind:"bank" as const};
  const saved=store.update(s=>saveAccount(s,account));
  await expect.poll(()=>store.getSnapshot().pending).toBe(true);
  expect(store.getSnapshot().state.accounts).toEqual([]);
  release();expect(await saved).toBe(true);expect(store.getSnapshot().state.accounts[0].name).toBe(account.name);
  expect(await store.update(s=>({...s,accounts:[]}))).toBe(false);
  expect(store.getSnapshot().state.accounts).toHaveLength(1);
});

test("vuelca los borradores antes de confirmar y no envía el estado financiero del navegador",async()=>{
  expect(await store.update(s=>({...s,forms:{account:{name:"Mi cuenta"}}}))).toBe(true);
  const account={id:randomUUID(),name:"Mi cuenta",kind:"cash" as const};
  expect(await store.update(s=>saveAccount(s,account))).toBe(true);
  expect(commands.map(c=>c.command.action)).toEqual(["working","saveAccount"]);
  expect(commands[1].command.args).toEqual([account]);
  expect(Object.keys(commands[1]).sort()).toEqual(["command","expectedVersion","id"]);
  expect(store.getSnapshot().saving).toBe(false);
});

test("respuesta perdida: reintento conserva id y contenido y no vuelve a aplicar la acción",async()=>{
  const account={id:randomUUID(),name:"Una sola cuenta",kind:"wallet" as const};loseResponse=true;
  expect(await store.update(s=>saveAccount(s,account))).toBe(false);
  expect(store.getSnapshot().state.accounts).toEqual([]);
  expect(store.getSnapshot().uncertain).toBe(true);
  expect(await store.update(s=>saveAccount(s,{...account,id:randomUUID()}))).toBe(false);
  expect(commands).toHaveLength(1);
  expect(await store.update(s=>saveAccount(s,account))).toBe(true);
  expect(commands[0]).toEqual(commands[1]);expect(state.accounts).toHaveLength(1);expect(state.revision).toBe(1);
});

test("un fallo de lectura antiguo no bloquea el estado ya confirmado", async () => {
  const originalRequest = globalThis.fetch;
  let rejectRead!: (reason: Error) => void;
  globalThis.fetch = async (url, init) => {
    if (!init?.method) return new Promise<Response>((_resolve, reject) => { rejectRead = reject; });
    return originalRequest(url, init);
  };
  focus!();
  const account = { id: randomUUID(), name: "Cuenta confirmada", kind: "cash" as const };
  expect(await store.update(s => saveAccount(s, account))).toBe(true);
  rejectRead(new Error("Old request failed"));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(store.getSnapshot().blocked).toBe(false);
  expect(store.getSnapshot().error).toBeNull();
  expect(store.getSnapshot().state.accounts[0].id).toBe(account.id);
});

test("la carga agrupa eventos de foco simultáneos y se recupera de un 503 transitorio", async () => {
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) {
      await gate;
      return Response.json({ code: "UNAVAILABLE" }, { status: 503 });
    }
    return Response.json(encodeFinance({ state, version }));
  };
  focus!();
  focus!();
  expect(calls).toBe(1);
  release();
  await expect.poll(() => calls).toBe(2);
  await expect.poll(() => store.getSnapshot().error).toBeNull();
  expect(store.getSnapshot().blocked).toBe(false);
});

test("usuario entrando: una primera consulta 503 no deja la app bloqueada si la siguiente responde", async () => {
  unsubscribe();
  let calls = 0;
  globalThis.fetch = async () => ++calls === 1
    ? Response.json({ code: "UNAVAILABLE" }, { status: 503 })
    : Response.json(encodeFinance({ state, version }));
  store = createServerStore("test-user");
  unsubscribe = store.subscribe(() => {});
  await expect.poll(() => store.getSnapshot().ready).toBe(true);
  expect(calls).toBe(2);
  expect(store.getSnapshot()).toMatchObject({ blocked: false, error: null });
});

test("fallo persistente de entrada: intentos limitados, referencia visible y ningún estado vacío utilizable", async () => {
  unsubscribe();
  let calls = 0;
  const reference = randomUUID();
  globalThis.fetch = async () => {
    calls++;
    return Response.json({ code: "UNAVAILABLE", reference }, { status: 503 });
  };
  store = createServerStore("test-user");
  unsubscribe = store.subscribe(() => {});
  await expect.poll(() => store.getSnapshot().ready).toBe(true);
  expect(calls).toBe(3);
  expect(store.getSnapshot().blocked).toBe(true);
  expect(store.getSnapshot().error).toContain(reference);
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "No crear", kind: "bank" }))).toBe(false);
});

test("503 después de guardar: no repite POST automáticamente y el reintento conserva el mismo recibo", async () => {
  const originalRequest = globalThis.fetch;
  let first = true;
  globalThis.fetch = async (url, init) => {
    const response = await originalRequest(url, init);
    if (init?.method === "POST" && first) {
      first = false;
      return Response.json({ code: "UNAVAILABLE" }, { status: 503 });
    }
    return response;
  };
  const account = { id: randomUUID(), name: "Cuenta única", kind: "bank" as const };
  expect(await store.update(s => saveAccount(s, account))).toBe(false);
  expect(commands).toHaveLength(1);
  expect(await store.update(s => saveAccount(s, account))).toBe(true);
  expect(commands[0]).toEqual(commands[1]);
  expect(state.accounts).toHaveLength(1);
});

for (const status of [401, 403]) test(`una respuesta ${status} no dispara reintentos de lectura`, async () => {
  unsubscribe();
  let calls = 0;
  let destination = "";
  window.location.replace = (url: string | URL) => { destination = String(url); };
  globalThis.fetch = async () => { calls++; return Response.json({ code: "DENIED" }, { status }); };
  store = createServerStore("test-user");
  unsubscribe = store.subscribe(() => {});
  if (status === 401) await expect.poll(() => destination).toBe("/auth/sign-in");
  else {
    await expect.poll(() => store.getSnapshot().ready).toBe(true);
    expect(store.getSnapshot().blocked).toBe(true);
  }
  expect(calls).toBe(1);
});

test("al cambiar sesión retira cuentas y borradores anteriores e impide nuevos envíos", async () => {
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "Cuenta de la sesión anterior", kind: "bank" }))).toBe(true);
  const sentBefore = commands.length;
  expect(await store.update(s => ({ ...s, forms: { private: { note: "Borrador anterior" } } }))).toBe(true);
  let identity: string | null = null;
  globalThis.fetch = async (_url, init) => {
    identity = new Headers(init?.headers).get("X-Remindme-User");
    return Response.json({ code: "SESSION_CHANGED" }, { status: 401 });
  };
  focus!();
  await expect.poll(() => store.getSnapshot().blocked).toBe(true);
  expect(identity).toBe("test-user");
  expect(store.getSnapshot().state.accounts).toEqual([]);
  expect(store.getSnapshot().state.forms).toEqual({});
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "No enviar", kind: "bank" }))).toBe(false);
  expect(commands).toHaveLength(sentBefore);
});

for (const type of ["storage", SESSION_ENDED_EVENT]) test(`cierre ${type}: una respuesta POST tardía no repuebla el espacio anterior`, async () => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }); waitPost = () => gate;
  const saving = store.update(s => saveAccount(s, { id: randomUUID(), name: "Privada anterior", kind: "cash" }));
  await expect.poll(() => store.getSnapshot().pending).toBe(true);
  windowEvents.get(type)!(Object.assign(new Event(type), { key: SESSION_CHANGED_KEY }));
  expect(store.getSnapshot().blocked).toBe(true);
  release(); expect(await saving).toBe(false);
  expect(store.getSnapshot().state).toEqual(emptyFinance());
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "No enviar", kind: "bank" }))).toBe(false);
});

test("cierre durante autoguardado descarta el borrador aunque la respuesta llegue después", async () => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }); waitPost = () => gate;
  await store.update(s => ({ ...s, forms: { private: { note: "No mostrar después" } } }));
  focus!();
  await expect.poll(() => store.getSnapshot().saving).toBe(true);
  windowEvents.get(SESSION_ENDED_EVENT)!(new Event(SESSION_ENDED_EVENT));
  release(); await new Promise(resolve => setTimeout(resolve, 10));
  expect(store.getSnapshot()).toMatchObject({ blocked: true, saving: false });
  expect(store.getSnapshot().state.forms).toEqual({});
});

test("nueva instancia recupera solo SQL simulado: cuentas y borrador, sin depender de localStorage", async () => {
  const account = { id: randomUUID(), name: "Guardada en servidor", kind: "bank" as const };
  await store.update(s => saveAccount(s, account));
  await store.update(s => ({ ...s, forms: { account: { name: "Pendiente" } } }));
  // Force the existing working-state flush without another mutation.
  focus!(); await expect.poll(() => state.forms.account).toEqual({ name: "Pendiente" });
  unsubscribe(); store = createServerStore("test-user"); unsubscribe = store.subscribe(() => {});
  await expect.poll(() => store.getSnapshot().ready).toBe(true);
  expect(store.getSnapshot().state.accounts[0].id).toBe(account.id);
  expect(store.getSnapshot().state.forms).toEqual({ account: { name: "Pendiente" } });
});

test("conflicto de otra pestaña no escribe ni confirma; una nueva lectura recoge el estado vigente", async () => {
  const other = { id: randomUUID(), name: "Creada en otro dispositivo", kind: "wallet" as const };
  state = saveAccount(state, other); version++;
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "Intento obsoleto", kind: "bank" }))).toBe(false);
  expect(state.accounts).toHaveLength(1);
  unsubscribe(); store = createServerStore("test-user"); unsubscribe = store.subscribe(() => {});
  await expect.poll(() => store.getSnapshot().ready).toBe(true);
  expect(store.getSnapshot().state.accounts[0].id).toBe(other.id);
});

test("cierre entre cabeceras y cuerpo de una respuesta tampoco restaura datos", async () => {
  const originalRequest = globalThis.fetch;
  let release!: () => void, reading = false;
  const gate = new Promise<void>(resolve => { release = resolve; });
  globalThis.fetch = async (url, init) => {
    const response = await originalRequest(url, init);
    if (init?.method === "POST") {
      const json = response.json.bind(response);
      response.json = async () => { reading = true; await gate; return json(); };
    }
    return response;
  };
  const saving = store.update(s => saveAccount(s, { id: randomUUID(), name: "Respuesta anterior", kind: "bank" }));
  await expect.poll(() => reading).toBe(true);
  windowEvents.get(SESSION_ENDED_EVENT)!(new Event(SESSION_ENDED_EVENT));
  release(); expect(await saving).toBe(false);
  expect(store.getSnapshot().state).toEqual(emptyFinance());
});

test("401 en una lectura solapada también retira datos después de otro guardado", async () => {
  const originalRequest = globalThis.fetch;
  let release!: (value: Response) => void;
  globalThis.fetch = (url, init) => init?.method === "POST" ? originalRequest(url, init) : new Promise(resolve => { release = resolve; });
  focus!();
  expect(await store.update(s => saveAccount(s, { id: randomUUID(), name: "No conservar al revocar", kind: "bank" }))).toBe(true);
  release(Response.json({ code: "SESSION_CHANGED" }, { status: 401 }));
  await expect.poll(() => store.getSnapshot().blocked).toBe(true);
  expect(store.getSnapshot().state).toEqual(emptyFinance());
});

test("al volver la conexión el borrador pendiente espera un reintento manual", async () => {
  await store.update(s => ({ ...s, forms: { account: { name: "Pendiente de conexión" } } }));
  windowEvents.get("offline")!(new Event("offline"));
  windowEvents.get("online")!(new Event("online"));
  expect(store.getSnapshot()).toMatchObject({ saving: false, draftStatus: "unsaved" });
  expect(commands).toEqual([]);
  store.retryDraft();
  await expect.poll(() => store.getSnapshot().draftStatus).toBe("saved");
  expect(commands.map(item => item.command.action)).toEqual(["working"]);
});

test("al consultar el estado, un pago confirmado con respuesta perdida se reconoce por su identificador", async () => {
  const id = randomUUID();
  await store.update(s => saveCommitment(s, { id, name: "Cuota de prueba", kind: "debt",
    pinned: false, capitalCents: 0, pendingBreakdownCents: 0,
    installments: [{ date: localToday(), remainingCents: 10000 }] }));
  await store.update(s => ({ ...s, draft: { ...newDraft(s, id), source: "none" } }));
  focus!();
  await expect.poll(() => store.getSnapshot().draftStatus).toBe("saved");
  const draftId = store.getSnapshot().state.draft?.id;
  loseResponse = true;
  expect(await store.update(s => confirmPayment(s, false))).toBe(false);
  expect(store.getSnapshot().uncertain).toBe(true);
  focus!();
  await expect.poll(() => store.getSnapshot().uncertain).toBe(false);
  expect(store.getSnapshot().state.records.map(record => record.id)).toEqual([draftId]);
  expect(commands.filter(item => item.command.action === "confirmPayment")).toHaveLength(1);
});
