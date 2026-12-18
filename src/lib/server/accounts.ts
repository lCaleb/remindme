import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { accountDetails } from "../account-policy";
import type { Account } from "../demo-finance";
import { centsToDecimal, decimalToCents } from "../finance-contracts";
import { FinanceError } from "./finance-error";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type AccountCommand = {
  id: string;
  expectedRevision: number;
  action: "create_account" | "update_account";
  account: { id: string; name: string; kind: NonNullable<Account["kind"]> };
};
type AccountDTO = { id: string; name: string; kind: NonNullable<Account["kind"]>; balance: string; currency: "COP"; updatedOn: string; reconciled: boolean };
type AccountRow = { id: string; name: string; kind: NonNullable<Account["kind"]>; balance: string; updated_on: string; reconciled: boolean };
type AccountsResult = { revision: number; accounts: AccountDTO[] };

export function parseAccountCommand(value: unknown): AccountCommand {
  const bad = () => { throw new FinanceError(422, "INVALID_COMMAND", "Revisa los datos de la cuenta."); };
  if (!value || typeof value !== "object" || Array.isArray(value)) return bad();
  const command = value as Record<string, unknown>;
  if (Object.keys(command).sort().join() !== "account,action,expectedRevision,id" || typeof command.id !== "string" || !uuid.test(command.id) ||
    !Number.isSafeInteger(command.expectedRevision) || (command.expectedRevision as number) < 0 || (command.expectedRevision as number) > 2147483646 ||
    typeof command.action !== "string" || !["create_account", "update_account"].includes(command.action) || !command.account || typeof command.account !== "object" || Array.isArray(command.account)) return bad();
  const account = command.account as Record<string, unknown>;
  if (Object.keys(account).sort().join() !== "id,kind,name" || typeof account.id !== "string" || !uuid.test(account.id) || typeof account.name !== "string" ||
    typeof account.kind !== "string" || !["bank", "wallet", "cash"].includes(account.kind)) return bad();
  try { accountDetails(account as AccountCommand["account"], []); } catch { return bad(); }
  return {
    id: command.id.toLowerCase(), expectedRevision: command.expectedRevision as number, action: command.action as AccountCommand["action"],
    account: { id: account.id.toLowerCase(), name: account.name, kind: account.kind as AccountCommand["account"]["kind"] },
  };
}

export async function ensureWorkspace(client: PoolClient, ownerId: string) {
  await client.query("INSERT INTO remindme.workspaces(owner_id) VALUES ($1) ON CONFLICT DO NOTHING", [ownerId]);
}

export async function readAccounts(client: PoolClient, ownerId: string): Promise<AccountsResult> {
  const workspace = await client.query<{ revision: number }>("SELECT revision FROM remindme.workspaces WHERE owner_id = $1 FOR SHARE", [ownerId]);
  const rows = await client.query<AccountRow>(`SELECT id, name, kind, balance, to_char(updated_on, 'YYYY-MM-DD') AS updated_on, reconciled
    FROM remindme.accounts WHERE owner_id = $1 ORDER BY name, id`, [ownerId]);
  return {
    revision: workspace.rows[0]?.revision ?? 0,
    accounts: rows.rows.map((row) => ({ id: row.id, name: row.name, kind: row.kind, currency: "COP", balance: centsToDecimal(decimalToCents(row.balance)), updatedOn: row.updated_on, reconciled: row.reconciled })),
  };
}

/** Requires a transaction whose app.user_id was set from a verified session. */
export async function executeAccountCommand(client: PoolClient, ownerId: string, input: unknown): Promise<AccountsResult> {
  const command = parseAccountCommand(input);
  await ensureWorkspace(client, ownerId);
  // Serialize all mutations for this owner. Other owners never take this row lock.
  const workspace = await client.query<{ revision: number }>("SELECT revision FROM remindme.workspaces WHERE owner_id = $1 FOR UPDATE", [ownerId]);
  if (!workspace.rows.length) throw new FinanceError(403, "OWNER_CONTEXT", "No se pudo verificar el espacio de la cuenta.");
  const hash = createHash("sha256").update(JSON.stringify(command)).digest("hex");
  const previous = await client.query<{ request_hash: string; result: AccountsResult }>("SELECT request_hash, result FROM remindme.command_receipts WHERE owner_id = $1 AND id = $2", [ownerId, command.id]);
  if (previous.rows[0]) {
    if (previous.rows[0].request_hash !== hash) throw new FinanceError(409, "IDEMPOTENCY_CONFLICT", "Esta operación ya se utilizó con datos diferentes.");
    return previous.rows[0].result;
  }
  if (workspace.rows[0].revision !== command.expectedRevision) throw new FinanceError(409, "REVISION_CONFLICT", "Tus datos cambiaron. Actualiza la pantalla antes de guardar.");
  const before = await readAccounts(client, ownerId);
  const existing = before.accounts.find((account) => account.id === command.account.id);
  if (command.action === "create_account" && existing) throw new FinanceError(409, "ACCOUNT_EXISTS", "Esta cuenta ya existe.");
  if (command.action === "update_account" && !existing) throw new FinanceError(404, "ACCOUNT_NOT_FOUND", "No encontramos la cuenta.");
  let details;
  try {
    details = accountDetails(command.account, before.accounts.map((row) => ({ id: row.id, name: row.name, kind: row.kind, balanceCents: decimalToCents(row.balance), updated: row.updatedOn, reconciled: row.reconciled })));
  } catch (error) {
    throw new FinanceError(422, "INVALID_ACCOUNT", error instanceof Error ? error.message : "Revisa la cuenta.");
  }
  if (command.action === "create_account") {
    await client.query(`INSERT INTO remindme.accounts(owner_id,id,name,kind,updated_on)
      VALUES ($1,$2,$3,$4,(now() AT TIME ZONE 'America/Bogota')::date)`, [ownerId, command.account.id, details.name, details.kind]);
  } else {
    await client.query("UPDATE remindme.accounts SET name=$3, kind=$4 WHERE owner_id=$1 AND id=$2", [ownerId, command.account.id, details.name, details.kind]);
  }
  await client.query("UPDATE remindme.workspaces SET revision=revision+1, financial_revision=financial_revision+1, updated_at=now() WHERE owner_id=$1", [ownerId]);
  const result = await readAccounts(client, ownerId);
  const after = result.accounts.find((account) => account.id === command.account.id)!;
  await client.query(`INSERT INTO remindme.audit_events(owner_id,id,entity_id,event_type,revision,payload)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`, [ownerId, command.id, command.account.id, command.action, result.revision, JSON.stringify({ before: existing ?? null, after })]);
  await client.query("INSERT INTO remindme.command_receipts(owner_id,id,request_hash,result) VALUES ($1,$2,$3,$4::jsonb)", [ownerId, command.id, hash, JSON.stringify(result)]);
  return result;
}
