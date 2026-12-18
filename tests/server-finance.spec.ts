import { testDatabase } from "./helpers/sql-options";
import { test, expect } from "@playwright/test";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";
import { readFinance } from "../src/lib/server/finance-state";
import { executeFinance, type FinanceEnvelope } from "../src/lib/server/finance-commands";
import { newDraft, localToday, type Commitment } from "../src/lib/demo-finance";
import { encodeFinance, decodeFinance } from "../src/lib/finance-wire";
import { exportFinance } from "../src/lib/server/finance-export";
import { expandSchedule } from "../src/lib/demo-schedule";
import { correctionDefaults } from "../src/lib/payment-correction";

loadLocalEnvironment();
let pool: pg.Pool, client: pg.PoolClient, owner: string;
async function run(action: string, args: unknown[]) {
  const { version } = await readFinance(client,owner);
  return executeFinance(client,owner,{ id:randomUUID(),expectedVersion:version,command:{action,args} });
}
function commitment(patch: Partial<Commitment> = {}): Commitment {
  return { id:randomUUID(),name:"Compromiso de verificación",kind:"debt",pinned:true,capitalCents:0,pendingBreakdownCents:0,installments:[{date:localToday(),remainingCents:50000000}],...patch };
}

test("corrección histórica SQL: corte real, pago posterior, repetición idempotente y raíz inmutable", async () => {
  const account={id:randomUUID(),name:"Cuenta de corrección",kind:"bank"};
  await run("saveAccount",[account]); await run("adjustBalance",[account.id,200000000]);
  const item=commitment({interestBearing:true,capitalCents:400000000,interestThrough:"2026-10-01",interestRates:[{percent:2,period:"monthly",effectiveFrom:"2026-10-01"}],installments:[{date:"2026-11-01",remainingCents:50000000},{date:"2026-12-01",remainingCents:50000000}]});
  await run("saveCommitment",[item]);
  let current=await readFinance(client,owner);
  await run("working",[{forms:{},draft:{...newDraft(current.state,item.id),source:account.id,date:"2026-11-01",amountCents:50000000}}]);
  current=await run("confirmPayment",[false]); const original=current.state.records.at(-1)!;
  await run("working",[{forms:{},draft:{...newDraft(current.state,item.id),source:account.id,date:"2026-12-01",amountCents:30000000}}]);
  current=await run("confirmPayment",[false]);const later=structuredClone(current.state.records.at(-1)!);
  current=await run("adjustBalance",[account.id,90000000]);
  const request={id:randomUUID(),originalId:original.id,reason:"Importe verificado",parts:correctionDefaults(original).map(p=>({...p,amountCents:40000000,mode:"confirmed",interestCents:5000000}))};
  const envelope:FinanceEnvelope={id:randomUUID(),expectedVersion:current.version,command:{action:"correctPayment",args:[request,current.state.revision]}};
  const corrected=await executeFinance(client,owner,envelope);
  expect(corrected.state.accounts[0].balanceCents).toBe(90000000);
  expect(corrected.state.commitments[0].capitalCents).toBe(current.state.commitments[0].capitalCents+7000000);
  expect(corrected.state.records.find(r=>r.id===later.id)).toEqual(later);
  expect(corrected.state.records.find(r=>r.id===original.id)).toEqual({...original,status:"corrected"});
  expect(corrected.state.records.at(-1)!.correction?.rootPaymentId).toBe(original.id);
  const again=await executeFinance(client,owner,envelope);
  expect(again).toEqual(corrected);
  expect(decodeFinance(encodeFinance(corrected))).toEqual(corrected);
  const latest=corrected.state.records.at(-1)!;
  const second={...request,id:randomUUID(),originalId:latest.id,parts:correctionDefaults(latest).map(p=>({...p,amountCents:45000000}))};
  const twice=await run("correctPayment",[second,corrected.state.revision]);
  expect(twice.state.accounts[0].balanceCents).toBe(90000000);
  expect(twice.state.records.at(-1)!.correction?.rootPaymentId).toBe(original.id);
});
test.beforeAll(() => { pool = new pg.Pool({...testDatabase(),max:1}); });
test.beforeEach(async () => {client=await pool.connect();await client.query("BEGIN");owner=`verify:${randomUUID()}`;await client.query("SELECT set_config('app.user_id',$1,true)",[owner]);});
test.afterEach(async () => {await client.query("ROLLBACK");client.release();});
test.afterAll(async () => {await pool.end();});

test("espacio virgen, catálogos configurables y compromiso con cuotas/tasas vuelven desde SQL", async () => {
  const empty=await readFinance(client,owner);
  expect(empty.state.accounts).toEqual([]);expect(empty.state.commitments).toEqual([]);expect(empty.state.categories).toEqual([]);expect(empty.state.counterparts).toEqual([]);
  await run("saveCategory",["Mis ingresos"]);
  const type={id:randomUUID(),name:"Vivienda"};
  let current=await readFinance(client,owner);
  await run("saveCommitmentType",[type,current.state.revision,"type"]);
  const counterpart={id:randomUUID(),name:"Persona de verificación",bank:"Mi banco",reference:"Referencia privada",notes:""};
  await run("saveCounterpart",[counterpart]);
  const item=commitment({typeId:type.id,counterpartId:counterpart.id,interestBearing:true,capitalCents:400000000,interestRates:[{percent:2,period:"monthly",effectiveFrom:localToday()}]});
  await run("saveCommitment",[item]);
  current=await readFinance(client,owner);
  expect(current.state.commitments[0]).toMatchObject({id:item.id,typeName:"Vivienda",counterpartId:counterpart.id,capitalCents:400000000,interestRates:item.interestRates,installments:item.installments});
  await run("saveCommitmentType",[{...type,name:"Mi hogar"},current.state.revision,"type"]);
  expect((await readFinance(client,owner)).state.commitments[0].typeName).toBe("Mi hogar");
  expect(decodeFinance(encodeFinance(current))).toEqual(current);
});

test("ingreso, transferencia, cuotas, pago y corrección son transacciones idempotentes con historial", async () => {
  const a={id:randomUUID(),name:"Cuenta A",kind:"bank"},b={id:randomUUID(),name:"Cuenta B",kind:"cash"};
  await run("saveAccount",[a]);await run("saveAccount",[b]);await run("saveCategory",["Ingreso"]);
  await run("recordMovement",[{id:randomUUID(),kind:"income",accountId:a.id,targetId:"",commitmentId:"",amountCents:190000000,category:"Ingreso",date:localToday(),note:"",allowZero:false}]);
  await run("recordMovement",[{id:randomUUID(),kind:"transfer",accountId:a.id,targetId:b.id,commitmentId:"",amountCents:20000000,category:"",date:localToday(),note:"",allowZero:false}]);
  const item=commitment({kind:"chain",installments:[{date:localToday(),remainingCents:50000000}]});await run("saveCommitment",[item]);
  let current=await readFinance(client,owner);const draft={...newDraft(current.state,item.id),source:a.id};
  await run("working",[{forms:{},draft}]);
  current=await readFinance(client,owner);
  const pay:FinanceEnvelope={id:randomUUID(),expectedVersion:current.version,command:{action:"confirmPayment",args:[false]}};
  const paid=await executeFinance(client,owner,pay);
  expect(paid.state.accounts.find(x=>x.id===a.id)?.balanceCents).toBe(120000000);
  expect(paid.state.commitments[0].installments[0].remainingCents).toBe(0);
  const repeated=await executeFinance(client,owner,pay);expect(repeated.acknowledgement).toEqual(paid.acknowledgement);expect(repeated.state.records).toHaveLength(3);
  const record=paid.state.records.at(-1)!;
  await run("beginCorrection",[record.id]);current=await readFinance(client,owner);
  await run("working",[{forms:{},draft:{...current.state.draft!,amountCents:25000000,correctionReason:"Importe corregido"}}]);
  const corrected=await run("confirmPayment",[false]);
  expect(corrected.state.accounts.find(x=>x.id===a.id)?.balanceCents).toBe(145000000);
  expect(corrected.state.records.find(r=>r.id===record.id)?.status).toBe("corrected");
  expect(corrected.state.commitments[0].installments[0].remainingCents).toBe(25000000);
});

test("intereses automáticos reducen solo capital; ajustes y edición posterior conservan el historial", async () => {
  const a={id:randomUUID(),name:"Cuenta",kind:"bank"};await run("saveAccount",[a]);await run("adjustBalance",[a.id,190000000]);
  const date=new Date(`${localToday()}T12:00:00Z`);date.setUTCMonth(date.getUTCMonth()-1);
  const item=commitment({interestBearing:true,capitalCents:400000000,interestRates:[{percent:2,period:"monthly",effectiveFrom:date.toISOString().slice(0,10)}],installments:[{date:localToday(),remainingCents:35000000}]});await run("saveCommitment",[item]);
  let current=await readFinance(client,owner);await run("working",[{forms:{},draft:{...newDraft(current.state,item.id),source:a.id,bankMode:"auto"}}]);
  current=await run("confirmPayment",[false]);
  expect(current.state.commitments[0].capitalCents).toBe(373000000);
  const original=current.state.records.at(-1)!;
  await run("saveCommitment",[{...current.state.commitments[0],name:"Nombre actualizado"}]);
  current=await readFinance(client,owner);expect(current.state.records.find(r=>r.id===original.id)).toEqual(original);
  await run("adjustCommitmentFinance",[item.id,{kind:"rate",rate:{percent:1.5,period:"monthly",effectiveFrom:localToday()}},current.state.revision]);
  expect((await readFinance(client,owner)).state.commitments[0].interestRates?.at(-1)?.percent).toBe(1.5);
});

test("reserva, borrador, inclusión histórica y saldo cero se conservan sin duplicar efectos", async () => {
  const a={id:randomUUID(),name:"Cuenta",kind:"bank"};await run("saveAccount",[a]);await run("adjustBalance",[a.id,190000000]);
  const item=commitment({kind:"chain"});await run("saveCommitment",[item]);
  await run("reserveMoney",[a.id,[{commitmentId:item.id,amountCents:50000000}],randomUUID()]);
  await run("startReservedPayment",[a.id]);let current=await readFinance(client,owner);
  expect(current.state.reservations).toHaveLength(1);
  const adjustment=current.state.records.find(r=>r.balanceScope==="account")!;
  await run("working",[{forms:{note:{value:"Pendiente"}},draft:{...current.state.draft!,includedInAdjustmentId:adjustment.id}}]);
  current=await run("confirmPayment",[false]);
  expect(current.state.accounts[0].balanceCents).toBe(190000000);expect(current.state.reservations).toEqual([]);
  expect(current.state.records.at(-1)?.includedInAdjustmentId).toBe(adjustment.id);
  const original = current.state.records.at(-1)!;
  await run("beginCorrection", [original.id]);
  current = await readFinance(client, owner);
  await run("working", [{ forms: {}, draft: { ...current.state.draft!, amountCents: 25000000, correctionReason: "Importe real" } }]);
  current = await run("confirmPayment", [false]);
  expect(current.state.accounts[0].balanceCents).toBe(190000000);
  expect(current.state.records.find(r => r.id === original.id)?.status).toBe("corrected");
  expect(current.state.commitments[0].installments[0].remainingCents).toBe(25000000);
});

test("rechaza escribir un estado completo, idempotencia alterada y referencias ajenas", async () => {
  const current=await readFinance(client,owner);
  await expect(executeFinance(client,owner,{id:randomUUID(),expectedVersion:current.version,command:{action:"working",args:[{forms:{},draft:null,accounts:[{balanceCents:999}]}]}})).rejects.toMatchObject({status:422});
  await expect(run("confirmPayment",[{}])).rejects.toMatchObject({status:422});
  await expect(run("saveCommitment",[commitment({typeId:randomUUID()})])).rejects.toMatchObject({status:422});
  const envelope:FinanceEnvelope={id:randomUUID(),expectedVersion:current.version,command:{action:"saveCategory",args:["Uno"]}};
  await executeFinance(client,owner,envelope);
  await expect(executeFinance(client,owner,{...envelope,command:{action:"saveCategory",args:["Dos"]}})).rejects.toMatchObject({status:409});
});

test("exportación propia exacta, sin borradores ni datos de otro propietario", async () => {
  const account = { id: randomUUID(), name: "Cuenta exportada", kind: "bank" };
  await run("saveAccount", [account]);
  await run("adjustBalance", [account.id, 8500050]);
  await run("working", [{ forms: { note: { value: "Formulario sin confirmar" } }, draft: null }]);
  const exported = await exportFinance(client, owner) as {
    data: { accounts: { balanceCents: string }[]; forms?: unknown; draft?: unknown };
    audit: { id: string; createdAt: string }[];
  };
  expect(exported.data.accounts[0].balanceCents).toBe("85000.50");
  expect(exported.data).not.toHaveProperty("forms");
  expect(exported.data).not.toHaveProperty("draft");
  expect(JSON.stringify(exported)).not.toContain("Formulario sin confirmar");
  expect(exported.audit).toHaveLength(3);
  expect(exported.audit[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T.+Z$/);
  const other = `verify:${randomUUID()}`;
  await client.query("SELECT set_config('app.user_id',$1,true)", [other]);
  const isolated = await exportFinance(client, other) as typeof exported;
  expect(isolated.data.accounts).toEqual([]);
  expect(isolated.audit).toEqual([]);
  expect((await client.query("SELECT count(*)::int AS total FROM remindme.operations")).rows[0].total).toBe(0);
});

test("transferencia histórica SQL: dos cortes propios, efecto por lado, recibo único y referencias protegidas", async () => {
  const a = { id: randomUUID(), name: "Origen", kind: "bank" }, b = { id: randomUUID(), name: "Destino", kind: "cash" };
  await run("saveAccount", [a]); await run("saveAccount", [b]);
  await run("adjustBalance", [a.id, 100000000]); await run("adjustBalance", [b.id, 50000000]);
  let current = await readFinance(client, owner);
  const originCut = current.state.records.find(r => r.accountId === a.id)!.id;
  const targetCut = current.state.records.find(r => r.accountId === b.id)!.id;
  const op = { id: randomUUID(), kind: "transfer", accountId: a.id, targetId: b.id, commitmentId: "", category: "", date: localToday(), note: "", amountCents: 20000000, allowZero: false,
    includedInAdjustmentId: originCut, targetIncludedInAdjustmentId: targetCut };
  await expect(run("recordMovement", [{ ...op, targetIncludedInAdjustmentId: originCut }])).rejects.toMatchObject({ status: 422 });
  const envelope: FinanceEnvelope = { id: randomUUID(), expectedVersion: current.version, command: { action: "recordMovement", args: [op] } };
  current = await executeFinance(client, owner, envelope);
  expect(current.state.accounts.find(x => x.id === a.id)!.balanceCents).toBe(100000000);
  expect(current.state.accounts.find(x => x.id === b.id)!.balanceCents).toBe(50000000);
  expect(current.state.records.at(-1)).toMatchObject({ targetAccountId: b.id, targetBeforeCents: 50000000, targetAfterCents: 50000000, targetIncludedInAdjustmentId: targetCut });
  expect((await executeFinance(client, owner, envelope)).state.records).toHaveLength(3);
  const stored = (await client.query("SELECT target_account_id,target_included_adjustment_id FROM remindme.operations WHERE owner_id=$1 AND id=$2", [owner, op.id])).rows[0];
  expect(stored.target_account_id).toBe(b.id); expect(stored.target_included_adjustment_id).toBe(targetCut);
  await client.query("SAVEPOINT foreign_target");
  const invalidId = randomUUID();
  await expect(client.query("INSERT INTO remindme.operations(owner_id,id,ordinal,account_id,financial_date,kind,data) VALUES($1,$2,99,$3,$4,'transfer',$5::jsonb)", [owner, invalidId, a.id, localToday(), JSON.stringify({ ...current.state.records.at(-1), id: invalidId, targetAccountId: randomUUID() })])).rejects.toMatchObject({ code: "23503" });
  await client.query("ROLLBACK TO SAVEPOINT foreign_target");
});

test("antecedente SQL: persiste evidencia sin cambiar deuda, cuentas o cuotas y sin duplicar el recibo", async () => {
  const item = commitment({ capitalCents: 370000000, interestBearing: true });
  await run("saveCommitment", [item]);
  let current = await readFinance(client, owner);
  const input = { id: randomUUID(), commitmentId: item.id, date: localToday(), amountCents: 35000000, note: "Ya incluido en el saldo inicial", alreadyIncluded: true, draftId: randomUUID() };
  const envelope: FinanceEnvelope = { id: randomUUID(), expectedVersion: current.version, command: { action: "recordPaymentNote", args: [input, current.state.revision] } };
  const before = current.state.commitments;
  current = await executeFinance(client, owner, envelope);
  expect(current.state.commitments).toEqual(before); expect(current.state.accounts).toEqual([]);
  expect(current.state.records[0]).toMatchObject({ kind: "payment_note", amountCents: 35000000 });
  expect((await executeFinance(client, owner, envelope)).state.records).toHaveLength(1);
  await expect(run("recordPaymentNote", [{ ...input, id: randomUUID(), alreadyIncluded: false }, current.state.revision])).rejects.toMatchObject({ status: 422 });
});

test("calendario y ajustes: programación recurrente y preferencias se recuperan desde PostgreSQL", async () => {
  const start = `${localToday().slice(0, 7)}-01`;
  const item = commitment({ kind: "saving", installments: [], accumulatedCents: 0, goalCents: null,
    schedule: { mode: "recurring", start, end: null, days: [5, 20], amountCents: 5000000, exceptions: [] } });
  await run("saveCommitment", [item]);
  const settings = { dueEnabled: true, dueDays: 4, inactivityEnabled: false, inactivityDays: 60, repeatDays: 9 };
  await run("saveSettings", [settings]);
  const current = await readFinance(client, owner);
  expect(current.state.settings).toEqual(settings);
  expect(current.state.commitments[0].schedule).toEqual(item.schedule);
  const projected = expandSchedule(current.state.commitments[0], `${start.slice(0, 7)}-28`);
  expect(projected.installments.filter(i => i.date.startsWith(start.slice(0, 7))).map(i => i.date)).toEqual([`${start.slice(0, 7)}-05`, `${start.slice(0, 7)}-20`]);
  expect(current.state.records).toEqual([]);
});

test("asociación SQL: una sola salida enlazada a un pago que no descontó cuentas", async () => {
  const account = { id: randomUUID(), name: "Cuenta vinculada", kind: "bank" }; await run("saveAccount", [account]); await run("adjustBalance", [account.id, 100000000]);
  await run("saveCategory", ["Pagos propios"]);
  const item = commitment({ kind: "chain" }); await run("saveCommitment", [item]);
  let current = await readFinance(client, owner);
  await run("working", [{ forms: {}, draft: { ...newDraft(current.state, item.id), source: "none" } }]);
  current = await run("confirmPayment", [false]);
  const payment = current.state.records.at(-1)!, commitments = current.state.commitments;
  const expense = { id: randomUUID(), kind: "expense", paymentId: payment.id, accountId: account.id, targetId: "", commitmentId: "", category: "Pagos propios", note: "", date: localToday(), amountCents: payment.amountCents, allowZero: false };
  current = await run("recordMovement", [expense]);
  expect(current.state.accounts[0].balanceCents).toBe(50000000); expect(current.state.commitments).toEqual(commitments);
  expect(current.state.records.at(-1)?.linkedPaymentId).toBe(payment.id);
  await expect(run("recordMovement", [{ ...expense, id: randomUUID() }])).rejects.toMatchObject({ status: 422 });
});

test("fallo parcial de pago revierte juntos saldo, cuotas, reserva, revisión, auditoría y recibo", async () => {
  const account={id:randomUUID(),name:"Cuenta aislada",kind:"bank"};
  await run("saveAccount",[account]); await run("adjustBalance",[account.id,100000000]);
  const item=commitment({kind:"chain"}); await run("saveCommitment",[item]);
  await run("reserveMoney",[account.id,[{commitmentId:item.id,amountCents:20000000}],randomUUID()]);
  let current=await readFinance(client,owner);
  await run("working",[{forms:{},draft:{...newDraft(current.state,item.id),source:account.id}}]);
  current=await readFinance(client,owner);
  const counts=async()=> (await client.query("SELECT (SELECT count(*)::int FROM remindme.audit_events WHERE owner_id=$1) AS audit, (SELECT count(*)::int FROM remindme.command_receipts WHERE owner_id=$1) AS receipts",[owner])).rows[0];
  const beforeCounts=await counts();
  await client.query("SAVEPOINT incomplete_payment");
  const paid=await run("confirmPayment",[false]);
  expect(paid.state.accounts[0].balanceCents).toBe(50000000); expect(paid.state.reservations).toEqual([]);
  await expect(client.query("SELECT 1/0")).rejects.toMatchObject({code:"22012"});
  await client.query("ROLLBACK TO SAVEPOINT incomplete_payment");
  expect(await readFinance(client,owner)).toEqual(current);
  expect(await counts()).toEqual(beforeCounts);
});
