import { correctPayment } from "../payment-correction";
import { recordPaymentNote } from "../historical-payment-note";
import type { PoolClient } from "pg";
import { createHash } from "node:crypto";
import { type DemoState, confirmPayment, adjustBalance, beginCorrection, restoreDemo } from "../demo-finance";
import { recordMovement, saveAccount, associateCounterpart, saveCommitment, saveCommitmentType, adjustCommitmentFinance, reserveMoney, releaseReservation, startReservedPayment, saveCounterpart, saveCategory, saveSettings } from "../demo-operations";
import { stableJson, type FinanceCommand } from "../finance-command";
import { readFinance, writeFinance, writeWorking } from "./finance-state";
import { ensureWorkspace } from "./accounts";
import { FinanceError } from "./finance-error";

const handlers = { correctPayment, recordPaymentNote, confirmPayment, adjustBalance, beginCorrection, recordMovement, saveAccount, associateCounterpart, saveCommitment, saveCommitmentType, adjustCommitmentFinance, reserveMoney, releaseReservation, startReservedPayment, saveCounterpart, saveCategory, saveSettings };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type FinanceEnvelope = { id: string; expectedVersion: number; command: FinanceCommand };

function validateState(state: DemoState): DemoState {
  const result = restoreDemo(JSON.stringify(state));
  for (const entity of [...result.accounts,...result.commitments,...result.commitmentTypes,...result.counterparts,...result.records]) if (!uuid.test(entity.id)) throw new Error("Identificador no válido.");
  if (result.commitments.some(c => c.name.length > 120 || c.installments.length > 2400)) throw new Error("Revisa el nombre o la cantidad de cuotas.");
  if (result.counterparts.some(c => c.name.trim().length < 1 || c.name.length > 80 || c.bank.length > 80 || c.reference.trim().length < 1 || c.reference.length > 300 || c.notes.length > 300)) throw new Error("Revisa los datos de la contraparte.");
  if (result.draft && (!uuid.test(result.draft.id) || !result.commitments.some(c => c.id === result.draft!.commitmentId) || (result.draft.source !== "none" && !result.accounts.some(a => a.id === result.draft!.source)))) throw new Error("El borrador no corresponde a un compromiso y cuenta disponibles.");
  return result;
}

export function applyFinanceCommand(state: DemoState, command: FinanceCommand): DemoState {
  if (!command || typeof command.action !== "string" || !Array.isArray(command.args) || command.args.length > 4 || Object.keys(command).sort().join() !== "action,args") throw new Error("Revisa la operación.");
  if (command.action === "working") {
    if (command.args.length !== 1 || !command.args[0] || typeof command.args[0] !== "object") throw new Error("Revisa el borrador.");
    const value = command.args[0] as { forms: DemoState["forms"]; draft: DemoState["draft"] };
    if (Object.keys(value).sort().join() !== "draft,forms") throw new Error("El borrador no puede modificar saldos ni pagos.");
    return validateState({ ...state, forms: value.forms, draft: value.draft });
  }
  if (!Object.hasOwn(handlers, command.action)) throw new Error("Operación no disponible.");
  if (command.action === "confirmPayment" && (command.args.length !== 1 || typeof command.args[0] !== "boolean")) throw new Error("Confirma cómo se descontará el pago.");
  if (command.action === "recordMovement" && (!command.args[0] || typeof (command.args[0] as { allowZero?: unknown }).allowZero !== "boolean")) throw new Error("Confirma cómo se descontará el movimiento.");
  // The browser sends only action arguments. Always calculate against the locked server state.
  return validateState(Reflect.apply(handlers[command.action as keyof typeof handlers], undefined, [state,...command.args]));
}

export async function executeFinance(client: PoolClient, owner: string, value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new FinanceError(422,"INVALID_COMMAND","Revisa la operación.");
  const envelope = value as FinanceEnvelope;
  if (Object.keys(envelope).sort().join() !== "command,expectedVersion,id" || typeof envelope.id !== "string" || !uuid.test(envelope.id) || !Number.isSafeInteger(envelope.expectedVersion) || envelope.expectedVersion < 0) throw new FinanceError(422,"INVALID_COMMAND","Revisa la operación.");
  await ensureWorkspace(client,owner);
  await client.query("SELECT owner_id FROM remindme.workspaces WHERE owner_id=$1 FOR UPDATE", [owner]);
  const current = await readFinance(client,owner);
  const hash = createHash("sha256").update(stableJson(envelope)).digest("hex");
  const prior = (await client.query("SELECT request_hash,result FROM remindme.command_receipts WHERE owner_id=$1 AND id=$2", [owner,envelope.id])).rows[0];
  if (prior) {
    if (prior.request_hash !== hash) throw new FinanceError(409,"IDEMPOTENCY_CONFLICT","La operación ya se utilizó con datos diferentes.");
    return { ...current, acknowledgement: prior.result };
  }
  if (current.version !== envelope.expectedVersion) throw new FinanceError(409,"REVISION_CONFLICT","Los datos cambiaron en otra sesión. Recarga y revisa antes de guardar.");
  let next: DemoState;
  try { next = applyFinanceCommand(current.state,envelope.command); }
  catch (error) { throw new FinanceError(422,"INVALID_FINANCE_OPERATION",error instanceof TypeError ? "Revisa los datos de la operación." : error instanceof Error ? error.message : "Revisa la operación."); }
  if(envelope.command.action === "working") await writeWorking(client,owner,next);
  else await writeFinance(client,owner,current.state,next);
  const version = current.version + 1;
  await client.query("UPDATE remindme.workspaces SET revision=$2,financial_revision=$3,updated_at=now() WHERE owner_id=$1", [owner,version,next.revision]);
  const acknowledgement = { id: envelope.id, appliedVersion: version };
  await client.query("INSERT INTO remindme.audit_events(owner_id,id,entity_id,event_type,revision,payload) VALUES($1,$2,$2,$3,$4,$5::jsonb)", [owner,envelope.id,envelope.command.action,version,JSON.stringify({ financialRevision: next.revision, action: envelope.command.action, ...(envelope.command.action === "working" ? {} : { arguments: envelope.command.args }) })]);
  await client.query("INSERT INTO remindme.command_receipts(owner_id,id,request_hash,result) VALUES($1,$2,$3,$4::jsonb)", [owner,envelope.id,hash,JSON.stringify(acknowledgement)]);
  return { ...(await readFinance(client,owner)), acknowledgement };
}
