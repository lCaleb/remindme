import type { PoolClient } from "pg";
import { readFinance } from "./finance-state";
import { encodeFinance } from "../finance-wire";

/** A consistent, owner-scoped export. Editable forms and drafts are not confirmed records. */
export async function exportFinance(client: PoolClient, owner: string) {
  const { version, state } = await readFinance(client, owner);
  const confirmed: Partial<typeof state> = { ...state };
  delete confirmed.forms;
  delete confirmed.draft;
  const audit = (await client.query(`SELECT id, entity_id AS "entityId", event_type AS "eventType", revision, payload,
    to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt"
    FROM remindme.audit_events WHERE owner_id=$1 ORDER BY revision`, [owner])).rows;
  return encodeFinance({
    format: "remindme.export", schemaVersion: 1, exportedAt: new Date().toISOString(), storageVersion: version,
    currency: "COP", moneyEncoding: { fields: "*Cents", unit: "COP", representation: "decimal-string" },
    data: confirmed, audit,
  });
}
