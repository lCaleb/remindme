import { test, expect } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import { generateVAPIDKeys, generateRequestDetails } from "web-push";
import pg from "pg";
import { testDatabase } from "./helpers/sql-options";
import { loadLocalEnvironment } from "../src/lib/server/connection-options.mjs";
import { managePush } from "../src/lib/server/push-devices";
import { claim, deliver } from "../src/lib/server/push-job";
import { localToday } from "../src/lib/demo-finance";

loadLocalEnvironment();
const now = new Date("2026-12-14T15:00:00Z");
const later = (minutes:number) => new Date(+now + minutes*60000);
const owner = "verify:" + randomUUID();
const device = { endpoint:"https://web.push.apple.com/" + randomUUID(),
  keys:{auth:randomBytes(16).toString("base64url"),p256dh:generateVAPIDKeys().publicKey} };
let pool:pg.Pool, client:pg.PoolClient;
async function as(id:string) { await client.query("SELECT set_config('app.user_id',$1,true)",[id]); }
test.beforeAll(()=>{pool = new pg.Pool(testDatabase());});
test.beforeEach(async ()=>{
  client=await pool.connect();
  await client.query("BEGIN");
  await as(owner);
  expect(await managePush(client,owner,{action:"enable",subscription:device})).toBe(true);
  const id=randomUUID();
  await client.query("INSERT INTO remindme.commitments(owner_id,id,data) VALUES($1,$2,$3)",[owner,id,{id,kind:"chain",capitalCents:0}]);
  await client.query("INSERT INTO remindme.installments(owner_id,commitment_id,due_on,data) VALUES($1,$2,$3,$4)",[owner,id,"2026-12-16",{date:"2026-12-16",remainingCents:100}]);
  await client.query("UPDATE remindme.push_devices SET active_on=$1",[localToday(now)]);
});
test.afterEach(async ()=>{await client.query("ROLLBACK");client.release();});
test.afterAll(async ()=>{await pool.end();});

test("alta idempotente, aislamiento entre cuentas, cambio de sesión y baja",async()=>{
  await managePush(client,owner,{action:"enable",subscription:device});
  expect((await client.query("SELECT * FROM remindme.push_devices")).rowCount).toBe(1);
  const [pending]=await claim(client,owner,now);
  const other="verify:"+randomUUID();
  await as(other);
  expect((await client.query("SELECT * FROM remindme.push_devices")).rowCount).toBe(0);
  expect(await managePush(client,other,{action:"check",subscription:device})).toBe(false);
  await as(owner);
  expect(await deliver(client,owner,pending,async()=>{throw Error();},+now)).toBe("skipped");
  await as(other);
  await managePush(client,other,{action:"enable",subscription:device});
  await managePush(client,other,{action:"disable",subscription:device});
  expect((await client.query("SELECT * FROM remindme.push_devices")).rowCount).toBe(0);
});

test("aviso cifrado, reintento con token estable y deduplicación tras aceptación",async()=>{
  const [first]=await claim(client,owner,now);
  expect(await claim(client,owner,now)).toEqual([]);
  expect(await deliver(client,owner,first,async()=>{throw {statusCode:503};},+now)).toBe("failed");
  const [second]=await claim(client,owner,later(15));
  expect(second.token).toBe(first.token);
  const result=await deliver(client,owner,second,async(subscription,token,TTL)=>{
    const details=generateRequestDetails(subscription,JSON.stringify({token}),{TTL,vapidDetails:{...generateVAPIDKeys(),subject:"mailto:test@example.org"}});
    expect(details.body?.includes(token)).toBe(false);
    expect(TTL).toBe(49500);
  },+later(15));
  expect(result).toBe("accepted");
  expect(await claim(client,owner,later(35))).toEqual([]);
});

test("un pago entre la planificación y la entrega cancela el aviso y el reintento",async()=>{
  const [event]=await claim(client,owner,now);
  await client.query("UPDATE remindme.installments SET data=data || '{\"remainingCents\":0}'::jsonb");
  await client.query("UPDATE remindme.workspaces SET revision=revision+1 WHERE owner_id=$1",[owner]);
  expect(await deliver(client,owner,event,async()=>{throw Error();},+now)).toBe("skipped");
  expect(await claim(client,owner,later(20))).toEqual([]);
});

test("se retiran los endpoints caducados",async()=>{
  const [event]=await claim(client,owner,now);
  expect(await deliver(client,owner,event,async()=>{throw {statusCode:410};},+now)).toBe("removed");
  expect((await client.query("SELECT * FROM remindme.push_devices")).rowCount).toBe(0);
});
