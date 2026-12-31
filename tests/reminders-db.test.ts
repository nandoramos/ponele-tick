import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { defaultRule } from "../src/lib/recurrence/rules";
import { parseReminders, type ReminderConfig } from "../src/lib/reminders/config";
import { reminderDueAt } from "../src/lib/reminders/due";

const makeClock=():ReminderConfig=>({id:randomUUID(),kind:"clock",time:"18:00",message:"Metele que se te va el día",snoozeMinutes:45});
const makeRelative=():ReminderConfig=>({id:randomUUID(),kind:"relative",minutesBefore:60,message:null,snoozeMinutes:null});

test("validación de avisos relativos o a hora explícita, posposición y zona horaria",()=>{
 const clock=makeClock(),relative=makeRelative();
 assert.equal(parseReminders(JSON.stringify([clock]),true,null).ok,true);
 assert.equal(parseReminders(JSON.stringify([relative]),true,null).ok,false);
 assert.equal(parseReminders(JSON.stringify([relative]),false,"14:00").ok,false);
 assert.equal(parseReminders(JSON.stringify([clock,clock]),true,null).ok,false);
 assert.deepEqual(parseReminders(JSON.stringify([clock,relative]),true,"14:00"),{ok:true,reminders:[clock,relative]});
 assert.equal(reminderDueAt(clock,"2027-01-01",null,"America/Montevideo")?.toISOString(),"2027-01-01T21:00:00.000Z");
 assert.equal(reminderDueAt(relative,"2027-01-01","00:30","America/Montevideo")?.toISOString(),"2027-01-01T02:30:00.000Z");
 const missing:ReminderConfig={...clock,kind:"clock",time:"02:30"};
 assert.equal(reminderDueAt(missing,"2027-03-14",null,"America/New_York"),null);
});

test("varios avisos en evento sin tick y serie con apariciones independientes",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try{
  await migrate(db,{migrationsFolder:"./drizzle"});const repo=ownerRepository(db,{id:"google:reminder"});await repo.ensureAccount();
  const clock=makeClock(),relative=makeRelative(),date="2027-01-01";
  const event=await repo.createItem({title:"Médico",isEvent:true,hasCheckbox:false,scheduledDate:date,scheduledTime:"17:00",reminders:[relative,clock]});
  assert.equal(event.hasCheckbox,false);assert.deepEqual((await repo.getItem(event.id)).reminders,[relative,clock]);
  assert.equal(await repo.moveItem(event.id,{list:"week"}),false);
  const series=await repo.createRecurringItem({title:"Gotas",scheduledDate:"2025-01-01",reminders:[clock]},defaultRule("2025-01-01"));
  const [first]=await repo.listActiveItems({date:"2025-01-01"});const [second]=await repo.listActiveItems({date:"2025-01-02"});
  assert.equal(first.seriesId,series.id);assert.notEqual(first.id,second.id);assert.deepEqual(first.reminders,[clock]);assert.deepEqual(second.reminders,[clock]);
  await repo.setItemCompleted(first.id,true);assert.equal((await repo.getItem(second.id)).completedAt,null);
  await repo.updateItem(second.id,{title:"Gotas",scheduledDate:"2025-01-02",reminders:[]});assert.deepEqual((await repo.getItem(second.id)).reminders,[]);
  assert.deepEqual((await repo.listActiveItems({date:"2025-01-03"}))[0].reminders,[clock]);
 }finally{await pg.close();}
});
