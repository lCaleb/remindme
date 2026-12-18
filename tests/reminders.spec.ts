import { test, expect } from "@playwright/test";
import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";
import { randomBytes, randomUUID } from "node:crypto";
import { reminders } from "../src/lib/server/push-job";
import { subscriptionOf } from "../src/lib/server/push-devices";
import { emptyFinance } from "../src/lib/empty-finance";
import { localToday, type Commitment } from "../src/lib/demo-finance";

const {settings}=emptyFinance();
const item:Commitment = { id:"a",name:"a",kind:"chain",pinned:false,capitalCents:0,
  pendingBreakdownCents:0,installments:[{date:"2026-12-16",remainingCents:1}] };
const today="2026-12-14";
test("inactividad independiente a los 46 días y cada 7 en Bogotá",()=>{
  expect(localToday(new Date("2026-12-15T04:59:00Z"))).toBe(today);
  const evaluate=(days:number)=>reminders(settings,[],new Date(Date.parse(today)-days*86400000).toISOString().slice(0,10),today);
  expect(evaluate(45)).toHaveLength(0);
  expect(evaluate(46)).toHaveLength(1);
  expect(evaluate(47)).toHaveLength(0);
  expect(evaluate(53)).toHaveLength(1);
  expect(reminders({...settings,inactivityEnabled:false},[],"2026-10-29",today)).toHaveLength(0);
});
test("herencia, excepciones, cuotas pagadas y recurrencia",()=>{
  const evaluate=(patch:Partial<Commitment>,dueEnabled=true)=>reminders({...settings,dueEnabled},[{...item,...patch}],today,today);
  expect(evaluate({})).toHaveLength(1);
  expect(evaluate({},false)).toHaveLength(0);
  expect(evaluate({reminder:"custom",reminderDays:2},false)).toHaveLength(1);
  expect(evaluate({reminder:"off"})).toHaveLength(0);
  expect(evaluate({kind:"bank"})).toHaveLength(0);
  expect(evaluate({installments:[{date:"2026-12-16",remainingCents:0}]})).toHaveLength(0);
  expect(evaluate({installments:[],schedule:{start:"2026-01-01",end:null,days:[16],amountCents:10,mode:"recurring",exceptions:[]}})).toHaveLength(1);
});
test("solo acepta servicios push conocidos y claves válidas",()=>{
  const keys={p256dh:generateVAPIDKeys().publicKey,auth:randomBytes(16).toString("base64url")};
  for (const endpoint of ["http://fcm.googleapis.com/a","https://fcm.googleapis.com.attacker.invalid/a","https://127.0.0.1/a","https://push.apple.com:8000/a"])
    expect(()=>subscriptionOf({endpoint,keys})).toThrow();
  expect(subscriptionOf({endpoint:"https://fcm.googleapis.com/a",keys})).toHaveProperty("keys",keys);
});
test("worker sin ventana abierta muestra solo texto genérico y abre un destino local",async()=>{
  const handlers:Record<string,(event:unknown)=>void>={};
  const messages: {body:string;data:string}[]=[];
  const urls:string[]=[];
  const token=randomUUID();
  runInNewContext(readFileSync("public/sw.js","utf8"),{URL,self:{
    location:{origin:"https://example.org"},addEventListener:(name:string,handler:typeof handlers[string])=>handlers[name]=handler,
    registration:{showNotification:async (_:string,data:typeof messages[number])=>messages.push(data)}
  },clients:{openWindow:async (url:string)=>urls.push(url)}});
  const waitUntil=(pending:Promise<unknown>)=>pending;
  handlers.push({waitUntil,data:{json:()=>({token,amount:"privado"})}});
  expect(messages[0].body).not.toContain("privado");
  for(const data of [messages[0].data,"https://otro.invalid/"]) handlers.notificationclick({waitUntil,notification:{close(){},data}});
  expect(urls).toEqual(["https://example.org/aviso/"+token,"https://example.org/"]);
});
