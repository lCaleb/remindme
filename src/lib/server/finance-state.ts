import type { PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { emptyFinance } from "../empty-finance";
import { type Commitment, type DemoState, type Record as FinanceRecord, restoreDemo } from "../demo-finance";
import { centsToDecimal } from "../finance-contracts";
import { stableJson } from "../finance-command";
import { readAccounts, ensureWorkspace } from "./accounts";
import { decimalToCents } from "../finance-contracts";

export async function readFinance(client: PoolClient, owner: string): Promise<{ version: number; state: DemoState }> {
  await ensureWorkspace(client, owner);
  const accounts = await readAccounts(client, owner); // shared owner lock held through transaction
  const payload = (await client.query(`SELECT financial_revision,
    coalesce((SELECT jsonb_agg(name ORDER BY name) FROM remindme.categories WHERE owner_id=$1),'[]') AS categories,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name) FROM remindme.commitment_types WHERE owner_id=$1),'[]') AS types,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'bank',bank,'reference',reference,'notes',notes) ORDER BY name) FROM remindme.counterparties WHERE owner_id=$1),'[]') AS counterparts,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'data',data) ORDER BY id) FROM remindme.commitments WHERE owner_id=$1),'[]') AS commitments,
    coalesce((SELECT jsonb_agg(jsonb_build_object('commitment_id',commitment_id,'data',data) ORDER BY due_on) FROM remindme.installments WHERE owner_id=$1),'[]') AS installments,
    coalesce((SELECT jsonb_agg(jsonb_build_object('commitment_id',commitment_id,'effective_from',to_char(effective_from,'YYYY-MM-DD'),'period',period,'percent',percent::text) ORDER BY effective_from) FROM remindme.interest_conditions WHERE owner_id=$1),'[]') AS rates,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'data',data,'status',status) ORDER BY ordinal) FROM remindme.operations WHERE owner_id=$1),'[]') AS operations,
    coalesce((SELECT jsonb_agg(jsonb_build_object('operation_id',operation_id,'data',data) ORDER BY commitment_id) FROM remindme.operation_applications WHERE owner_id=$1),'[]') AS applications,
    coalesce((SELECT jsonb_agg(data ORDER BY id) FROM remindme.reservations WHERE owner_id=$1),'[]') AS reservations,
    (SELECT jsonb_build_object('forms',forms,'draft',draft,'settings',settings) FROM remindme.working_state WHERE owner_id=$1) AS working
    FROM remindme.workspaces WHERE owner_id=$1`, [owner])).rows[0];
  const state = emptyFinance();
  state.revision = payload.financial_revision;
  state.accounts = accounts.accounts.map(a => ({ id:a.id,name:a.name,kind:a.kind,balanceCents:decimalToCents(a.balance),updated:a.updatedOn,reconciled:a.reconciled }));
  state.categories = payload.categories;
  state.commitmentTypes = payload.types;
  state.counterparts = payload.counterparts;
  const installments = payload.installments as {commitment_id:string;data:Commitment['installments'][number]}[];
  const rates = payload.rates as {commitment_id:string;percent:string|null;period:'monthly'|'annual';effective_from:string}[];
  state.commitments = (payload.commitments as {id:string;data:Omit<Commitment,'installments'>}[]).map(row => {
    const item:Commitment={...row.data,installments:installments.filter(i=>i.commitment_id===row.id).map(i=>i.data)};
    const conditions=rates.filter(r=>r.commitment_id===row.id);
    if(conditions.length)item.interestRates=conditions.map(r=>({percent:r.percent===null?null:Number(r.percent),period:r.period,effectiveFrom:r.effective_from}));
    return item;
  });
  const applications=payload.applications as {operation_id:string;data:NonNullable<FinanceRecord['applications']>[number]}[];
  state.records=(payload.operations as {id:string;data:FinanceRecord;status:'active'|'corrected'}[]).map(row=>{
    const record:FinanceRecord={...row.data,...(row.status==='corrected'||row.data.kind==='payment'?{status:row.status}:{})};
    const parts=applications.filter(a=>a.operation_id===row.id).map(a=>a.data);if(parts.length)record.applications=parts;return record;
  });
  state.reservations=payload.reservations;
  if(payload.working){state.forms=payload.working.forms;state.draft=payload.working.draft;state.settings=payload.working.settings;}
  return { version: accounts.revision, state: restoreDemo(JSON.stringify(state)) };
}

/** Server-generated state only; all entity references stay in this owner's namespace. */
export async function writeFinance(client: PoolClient, owner: string, before: DemoState, state: DemoState) {
  for (const a of state.accounts) {
    if (stableJson(before.accounts.find(row=>row.id===a.id))===stableJson(a)) continue;
    await client.query(`INSERT INTO remindme.accounts(owner_id,id,name,kind,balance,updated_on,reconciled) VALUES($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name,kind=excluded.kind,balance=excluded.balance,updated_on=excluded.updated_on,reconciled=excluded.reconciled`,
    [owner,a.id,a.name,a.kind,centsToDecimal(a.balanceCents),a.updated,a.reconciled]);
  }
  for (const name of state.categories.filter(name=>!before.categories.includes(name))) await client.query("INSERT INTO remindme.categories(owner_id,id,name) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", [owner,randomUUID(),name]);
  for (const t of state.commitmentTypes.filter(t=>stableJson(before.commitmentTypes.find(row=>row.id===t.id))!==stableJson(t))) await client.query("INSERT INTO remindme.commitment_types(owner_id,id,name) VALUES($1,$2,$3) ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name", [owner,t.id,t.name]);
  for (const c of state.counterparts.filter(c=>stableJson(before.counterparts.find(row=>row.id===c.id))!==stableJson(c))) await client.query(`INSERT INTO remindme.counterparties(owner_id,id,name,bank,reference,notes) VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name,bank=excluded.bank,reference=excluded.reference,notes=excluded.notes`, [owner,c.id,c.name.trim(),c.bank,c.reference,c.notes]);
  for (const c of state.commitments) {
    const previousCommitment=before.commitments.find(row=>row.id===c.id);
    if(stableJson(previousCommitment)===stableJson(c))continue;
    const { installments, interestRates, ...data } = c;
    await client.query("INSERT INTO remindme.commitments(owner_id,id,data) VALUES($1,$2,$3::jsonb) ON CONFLICT(owner_id,id) DO UPDATE SET data=excluded.data", [owner,c.id,JSON.stringify(data)]);
    for (const i of installments.filter(i=>stableJson(previousCommitment?.installments.find(row=>row.date===i.date))!==stableJson(i))) await client.query(`INSERT INTO remindme.installments(owner_id,commitment_id,due_on,data) VALUES($1,$2,$3,$4::jsonb)
      ON CONFLICT(owner_id,commitment_id,due_on) DO UPDATE SET data=excluded.data`, [owner,c.id,i.date,JSON.stringify(i)]);
    if(previousCommitment?.installments.some(i=>!installments.some(row=>row.date===i.date))) await client.query("DELETE FROM remindme.installments WHERE owner_id=$1 AND commitment_id=$2 AND NOT(due_on=ANY($3::date[]))", [owner,c.id,installments.map(i => i.date)]);
    if(stableJson(previousCommitment?.interestRates)!==stableJson(interestRates)){
    await client.query("DELETE FROM remindme.interest_conditions WHERE owner_id=$1 AND commitment_id=$2", [owner,c.id]);
    for (const rate of interestRates ?? []) await client.query("INSERT INTO remindme.interest_conditions(owner_id,commitment_id,effective_from,period,percent) VALUES($1,$2,$3,$4,$5)", [owner,c.id,rate.effectiveFrom,rate.period,rate.percent === null ? null : String(rate.percent)]);
    }
  }
  for (const [index, r] of state.records.entries()) {
    const { applications, ...data } = r;
    delete data.status;
    const previous = before.records.find(item => item.id === r.id);
    if (previous) {
      const { applications: oldApplications, ...oldData } = previous;
      delete oldData.status;
      if (stableJson(data) !== stableJson(oldData) || stableJson(applications) !== stableJson(oldApplications)) throw new Error("No se permite reescribir un movimiento confirmado.");
      if (previous.status !== r.status) await client.query("UPDATE remindme.operations SET status=$3 WHERE owner_id=$1 AND id=$2", [owner,r.id,r.status ?? "active"]);
    } else {
      await client.query("INSERT INTO remindme.operations(owner_id,id,ordinal,account_id,financial_date,kind,data,status) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8)", [owner,r.id,index,state.accounts.some(a => a.id === r.accountId) ? r.accountId : null,r.date,r.kind,JSON.stringify(data),r.status ?? "active"]);
      for (const part of applications ?? []) await client.query("INSERT INTO remindme.operation_applications(owner_id,operation_id,commitment_id,data) VALUES($1,$2,$3,$4::jsonb)", [owner,r.id,part.commitmentId,JSON.stringify(part)]);
    }
  }
  // Reservations are replaceable working allocations; operations/audit stay append-only.
  if(stableJson(before.reservations)!==stableJson(state.reservations)){
  await client.query("DELETE FROM remindme.reservations WHERE owner_id=$1", [owner]);
  for (const r of state.reservations) await client.query("INSERT INTO remindme.reservations(owner_id,id,account_id,commitment_id,data) VALUES($1,$2,$3,$4,$5::jsonb)", [owner,r.id,r.accountId,r.commitmentId,JSON.stringify(r)]);
  }
  await writeWorking(client,owner,state);
}

export async function writeWorking(client:PoolClient,owner:string,state:DemoState){
  await client.query(`INSERT INTO remindme.working_state(owner_id,forms,draft,settings) VALUES($1,$2::jsonb,$3::jsonb,$4::jsonb)
    ON CONFLICT(owner_id) DO UPDATE SET forms=excluded.forms,draft=excluded.draft,settings=excluded.settings`, [owner,JSON.stringify(state.forms),JSON.stringify(state.draft),JSON.stringify(state.settings)]);
}
