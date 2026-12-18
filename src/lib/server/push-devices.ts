import { createHash, ECDH } from "node:crypto";
import type { PoolClient } from "pg";
import type { PushSubscription } from "web-push";
import { ensureWorkspace } from "./accounts";
import { FinanceError } from "./finance-error";
import { localToday } from "../demo-finance";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function subscriptionOf(input: unknown): PushSubscription {
  const invalid = () => new FinanceError(422, "INVALID_PUSH", "Revisa los permisos de avisos de este navegador.");
  const { endpoint, keys } = (input ?? {}) as PushSubscription;
  if (typeof endpoint !== "string" || endpoint.length > 2048 || !URL.canParse(endpoint)) throw invalid();
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash ||
      url.href !== endpoint || url.pathname === "/" ||
      !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)$/.test(url.hostname))
    throw invalid();
  const { auth, p256dh } = keys ?? {};
  if (typeof auth !== "string" || typeof p256dh !== "string" ||
      !/^[\w-]{22}$/.test(auth) || !/^[\w-]{87}$/.test(p256dh)) throw invalid();
  try { ECDH.convertKey(Buffer.from(p256dh, "base64url"), "prime256v1"); }
  catch { throw invalid(); }
  return { endpoint, keys: { auth, p256dh } };
}

export async function managePush(client: PoolClient, owner: string, input: unknown) {
  const { action, subscription } = (input ?? {}) as { action: string; subscription: unknown };
  if (!["check", "enable", "disable"].includes(action))
    throw new FinanceError(422, "INVALID_ACTION", "Revisa la acción de avisos.");
  const today = localToday();
  await client.query("UPDATE remindme.push_devices SET active_on=$2 WHERE owner_id=$1 AND active_on<$2", [owner,today]);
  if (!subscription && action === "check") return false;
  const device = subscriptionOf(subscription);
  const proof = hash(JSON.stringify(device));
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [proof]);
  await client.query("SELECT remindme.unlink_previous($1)", [proof]);
  if (action === "disable") {
    await client.query("DELETE FROM remindme.push_devices WHERE owner_id=$1 AND proof=$2", [owner,proof]);
    return false;
  }
  if (action === "enable") {
    await ensureWorkspace(client,owner);
    await client.query(`INSERT INTO remindme.push_devices(owner_id,endpoint_hash,proof,subscription,active_on)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT(proof) DO NOTHING`, [owner,hash(device.endpoint),proof,device,today]);
  }
  return !!(await client.query("SELECT 1 FROM remindme.push_devices WHERE owner_id=$1 AND proof=$2", [owner,proof])).rowCount;
}
