import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes,randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { pushRepository } from "../src/db/push-repository";
import { dispatchDueReminders } from "../src/lib/push/dispatch";
import { validateSubscription } from "../src/lib/push/subscription";
import type { ReminderConfig } from "../src/lib/reminders/config";

test("suscripción no puede usarse como proxy hacia URLs arbitrarias",()=>{
 const keys={p256dh:randomBytes(65).toString("base64url"),auth:randomBytes(16).toString("base64url")};
 assert.ok(validateSubscription({endpoint:"https://fcm.googleapis.com/fcm/send/test",keys}));
 assert.equal(validateSubscription({endpoint:"https://127.0.0.1/test",keys}),null);
 assert.equal(validateSubscription({endpoint:"https://fcm.googleapis.com.evil.test/test",keys}),null);
 assert.equal(validateSubscription({endpoint:"https://fcm.googleapis.com:123/test",keys}),null);
 assert.equal(validateSubscription({endpoint:"https://fcm.googleapis.com/test",keys:{...keys,auth:"x"}}),null);
});

test("envío único por dispositivo, estado, horario, revocación y autorización antes de mostrar",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try{
  await migrate(db,{migrationsFolder:"./drizzle"});
  const alice=ownerRepository(db,{id:"google:push-a"}),bob=ownerRepository(db,{id:"google:push-b"});
  await alice.ensureAccount();await bob.ensureAccount();
  const push=pushRepository(db),deviceId=randomUUID();
  const keys={endpoint:"https://fcm.googleapis.com/fcm/send/test",p256dh:randomBytes(65).toString("base64url"),auth:randomBytes(16).toString("base64url")};
  const subscription=await push.register("google:push-a",deviceId,keys);
  assert.equal((await push.register("google:push-a",deviceId,keys)).id,subscription.id);
  assert.equal(await push.activeDevice("google:push-a",deviceId),true);
  assert.equal(await push.activeDevice("google:push-b",deviceId),false);
  const date="2099-01-01",now=new Date(date+"T15:00:00Z");
  const clock=():ReminderConfig=>({id:randomUUID(),kind:"clock",time:"12:00",message:"Mensaje",snoozeMinutes:null});
  const event=await alice.createItem({title:"Evento",scheduledDate:date,hasCheckbox:false,isEvent:true,reminders:[clock()]});
  const done=await alice.createItem({title:"Hecha",scheduledDate:date,reminders:[clock()]});await alice.setItemCompleted(done.id,true);
  const archived=await alice.createItem({title:"Archivada",scheduledDate:date,reminders:[clock()]});await alice.archiveItem(archived.id);
  const deleted=await alice.createItem({title:"Borrada",scheduledDate:date,reminders:[clock()]});await alice.trashItem(deleted.id);
  await bob.createItem({title:"Privada",scheduledDate:date,reminders:[clock()]});
  await alice.createItem({title:"Antes",scheduledDate:"2099-01-02",scheduledTime:"12:00",reminders:[{id:randomUUID(),kind:"relative",minutesBefore:1440,message:null,snoozeMinutes:30}]});
  const sent:string[]=[];const deliveryIds:string[]=[];
  const result=await dispatchDueReminders(db,now,async(k,p)=>{assert.equal(k.endpoint,keys.endpoint);sent.push(p.title);deliveryIds.push(p.deliveryId);});
  assert.equal(result.sent,2);assert.deepEqual(new Set(sent),new Set(["Evento","Antes"]));
  assert.equal((await dispatchDueReminders(db,now,async()=>{throw Error("duplicate");})).claims,0);
  const eventDelivery=deliveryIds[sent.indexOf("Evento")];
  assert.equal((await push.authorizedDelivery("google:push-a",deviceId,eventDelivery))?.taskId,event.id);
  assert.equal(await push.authorizedDelivery("google:push-b",deviceId,eventDelivery),undefined);
  await alice.trashItem(event.id);assert.equal(await push.authorizedDelivery("google:push-a",deviceId,eventDelivery),undefined);
  await push.revoke("google:push-a",deviceId);assert.equal(await push.activeDevice("google:push-a",deviceId),false);
  assert.equal((await dispatchDueReminders(db,now,async()=>{throw Error("revoked");})).claims,0);
  await push.register("google:push-a",deviceId,keys);assert.equal((await dispatchDueReminders(db,now,async()=>{throw Error("duplicate on reconnect");})).claims,0);
  await alice.createItem({title:"Fallo",scheduledDate:date,reminders:[clock()]});
  assert.equal((await dispatchDueReminders(db,now,async()=>{throw Error("network ambiguous");})).failed,1);
  assert.equal((await dispatchDueReminders(db,now,async()=>{throw Error("must not retry");})).claims,0);
 }finally{await pg.close();}
});
