import pg from "pg";
import { sendNotification } from "web-push";
import { connectionOptions, loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";
import { claim, deliver } from "../src/lib/server/push-job";

loadLocalEnvironment();
const { VAPID_SUBJECT: subject, VAPID_PRIVATE_KEY: privateKey, VAPID_PUBLIC_KEY: publicKey } = process.env;
const live = process.argv.includes("--send");
const worker = process.argv.includes("--worker");
async function run() {
  const totals = { accepted:0, removed:0, failed:0, skipped:0, expired:0, planned:0 };
  if (!subject || !privateKey || !publicKey) throw new Error("VAPID");
  const client = new pg.Client(connectionOptions("DATABASE_URL"));
  await client.connect();
  try {
    const owners = await client.query("SELECT remindme.push_owners() AS owner");
    for (const { owner } of owners.rows) {
      try {
        await client.query("BEGIN");
        await client.query("SELECT set_config('app.user_id',$1,true)", [owner]);
        const deliveries = await claim(client,owner,new Date());
        await client.query(live ? "COMMIT" : "ROLLBACK");
        totals.planned += deliveries.length;
        if (live) for (const delivery of deliveries) {
          await client.query("BEGIN");
          await client.query("SELECT set_config('app.user_id',$1,true)", [owner]);
          const result = await deliver(client,owner,delivery,(subscription,token,TTL) =>
            sendNotification(subscription, JSON.stringify({token}), {
              TTL, timeout:8000, topic:token.replaceAll("-",""),
              vapidDetails:{subject,privateKey,publicKey},
            }));
          await client.query("COMMIT");
          totals[result]++;
        }
      } catch {
        await client.query("ROLLBACK");
        totals.failed++;
      }
    }
  } finally { await client.end(); }
  console.log(JSON.stringify({live,...totals}));
  if (totals.failed) process.exitCode = 1;
}
async function tick() {
  try {
    const hour = Number(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",timeZone:"America/Bogota"}).format(new Date()));
    if (!worker || (hour >= 8 && hour < 20)) await run();
  } catch {
    console.error("No se pudo ejecutar la tarea. Revisa VAPID, la conexión y las migraciones.");
    process.exitCode = 1;
  } finally {
    if (worker) setTimeout(tick, 15 * 60 * 1000);
  }
}
void tick();
