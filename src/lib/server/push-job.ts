import type { ClientBase } from "pg";
import type { PushSubscription } from "web-push";
import { hasInterest, localToday, type Commitment, type DemoState } from "../demo-finance";
import { expandSchedule } from "../demo-schedule";
import { emptyFinance } from "../empty-finance";
import { subscriptionOf } from "./push-devices";

type Preferences = DemoState["settings"];
type Reminder = { key: string; commitment?: string };
type Delivery = { device: string; revision: number; active: string; token: string; subscription: PushSubscription; expiry: number };
type Send = (subscription: PushSubscription, token: string, ttl: number) => Promise<unknown>;

const day = 86400000;
export function reminders(settings: Preferences, commitments: Commitment[], active: string, today: string) {
  const result: Reminder[] = [];
  const elapsed = (Date.parse(today) - Date.parse(active)) / day - settings.inactivityDays;
  if (settings.inactivityEnabled && elapsed >= 0 && elapsed % settings.repeatDays === 0)
    result.push({ key: "idle:" + today });
  for (const item of commitments) {
    if (item.reminder === "off" || (item.reminder !== "custom" && !settings.dueEnabled)) continue;
    if (hasInterest(item) && !item.capitalCents) continue;
    const ahead = item.reminder === "custom" ? item.reminderDays ?? 2 : settings.dueDays;
    const due = new Date(Date.parse(today) + day * ahead).toISOString().slice(0,10);
    const projected = expandSchedule(item, due);
    if (projected.installments.some(i => i.date === due && i.remainingCents > 0))
      result.push({ key: "due:" + item.id + ":" + due, commitment: item.id });
  }
  return result;
}

// The caller commits the claim before any network I/O. Concurrent runs share the
// same opaque token, including retries after a timeout or a worker restart.
export async function claim(client: ClientBase, owner: string, now: Date) {
  const today = localToday(now);
  const expiry = Date.parse(today + "T00:00:00-05:00") + day;
  await client.query("DELETE FROM remindme.push_events WHERE owner_id=$1 AND expires_at <= $2", [owner,now]);
  const devices = await client.query(`SELECT id,subscription,(SELECT revision FROM remindme.workspaces WHERE owner_id=$1) AS revision,to_char(active_on,'YYYY-MM-DD') AS active
    FROM remindme.push_devices WHERE owner_id=$1`, [owner]);
  if (!devices.rowCount) return [];
  const settings = (await client.query("SELECT settings FROM remindme.working_state WHERE owner_id=$1", [owner])).rows[0]?.settings ?? emptyFinance().settings;
  const rows = await client.query(`SELECT c.data,coalesce(jsonb_agg(i.data ORDER BY i.due_on)
    FILTER (WHERE i.due_on IS NOT NULL),'[]') AS installments
    FROM remindme.commitments c LEFT JOIN remindme.installments i
    ON i.owner_id=c.owner_id AND i.commitment_id=c.id WHERE c.owner_id=$1 GROUP BY c.owner_id,c.id`, [owner]);
  const items = rows.rows.map(r => ({...r.data, installments:r.installments}));
  const deliveries: Delivery[] = [];
  for (const device of devices.rows) {
    for (const event of reminders(settings,items,device.active,today)) {
      const row = await client.query(`INSERT INTO remindme.push_events AS e
        (owner_id,device_id,event_key,commitment_id,retry_at,expires_at)
        VALUES($1,$2,$3,$4,$5::timestamptz + interval '15 minutes',$6)
        ON CONFLICT(owner_id,device_id,event_key) DO UPDATE SET
          attempts=e.attempts+1,retry_at=excluded.retry_at
        WHERE NOT e.sent AND e.attempts<3 AND e.retry_at <= $5 AND e.expires_at > $5
        RETURNING token`, [owner,device.id,event.key,event.commitment,now,new Date(expiry)]);
      if (row.rowCount) deliveries.push({ device:device.id, revision:device.revision, active:device.active, subscription:subscriptionOf(device.subscription), token:row.rows[0].token, expiry });
    }
  }
  return deliveries;
}

export async function deliver(client: ClientBase, owner: string, delivery: Delivery, send: Send, now = Date.now()) {
  const { device, subscription, token, expiry } = delivery;
  const ttl = Math.floor((expiry-now)/1000);
  if (ttl < 1) return "expired";
  // A payment, saved preference, or new visit between planning and sending
  // invalidates this batch. The next run recomputes it from committed rows.
  const current = await client.query(`SELECT 1 FROM remindme.push_events e
    JOIN remindme.push_devices d ON d.owner_id=e.owner_id AND d.id=e.device_id
    JOIN remindme.workspaces w ON w.owner_id=e.owner_id
    WHERE e.owner_id=$1 AND e.token=$2 AND NOT e.sent AND w.revision=$3 AND d.active_on=$4
    FOR UPDATE OF e SKIP LOCKED`, [owner,token,delivery.revision,delivery.active]);
  if (!current.rowCount) return "skipped";
  try {
    await send(subscription, token, ttl);
  } catch (error) {
    const status = (error as {statusCode?: number})?.statusCode;
    if (status !== 404 && status !== 410) return "failed";
    await client.query("DELETE FROM remindme.push_devices WHERE owner_id=$1 AND id=$2", [owner,device]);
    return "removed";
  }
  await client.query("UPDATE remindme.push_events SET sent=true WHERE owner_id=$1 AND token=$2", [owner,token]);
  return "accepted";
}
