import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { defaultRule } from "../src/lib/recurrence/rules";

test("series: excepciones, edición de futuro y todas, patrones y papelera con historial",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try {
  await migrate(db,{migrationsFolder:"./drizzle"});
  const repo=ownerRepository(db,{id:"google:series"});await repo.ensureAccount();
  const start="2025-01-06";
  const rule={...defaultRule(start),frequency:"weekly" as const,weekdays:[0,2,4]};
  await repo.createRecurringItem({title:"Deporte",scheduledDate:start,scheduledTime:"18:00",hasCheckbox:true},rule);
  const row=async(date:string)=>(await repo.listActiveItems({date}))[0];
  const mon=await row(start),wed=await row("2025-01-08"),fri=await row("2025-01-10");
  await repo.setItemCompleted(mon.id,true);
  const completed=(await repo.getItem(mon.id)).completedAt?.toISOString();
  assert.ok(await repo.updateItem(wed.id,{title:"Deporte",scheduledDate:"2025-01-08",scheduledTime:"19:00"}));
  assert.equal((await row("2025-01-08")).scheduledTime,"19:00:00");
  assert.equal((await row("2025-01-10")).scheduledTime,"18:00:00");
  assert.ok(await repo.updateItem(fri.id,{title:"Entrenar",scheduledDate:"2025-01-10",scheduledTime:"20:00"},undefined,"future"));
  assert.equal((await row("2025-01-13")).title,"Entrenar");
  assert.equal((await row("2025-01-08")).scheduledTime,"19:00:00");
  assert.equal((await row(start)).completedAt?.toISOString(),completed);
  assert.ok(await repo.updateItem(fri.id,{title:"Rutina",scheduledDate:"2025-01-10",scheduledTime:"17:00"},undefined,"all"));
  assert.equal((await row(start)).title,"Deporte");
  assert.equal((await row(start)).completedAt?.toISOString(),completed);
  assert.equal((await row("2025-01-13")).title,"Rutina");
  assert.equal((await row("2025-01-08")).scheduledTime,"19:00:00");
  // Pattern change preserves completion, suppresses obsolete generated rows, and materializes newly matching dates.
  const next=await row("2025-01-13");
  const oldWed=await row("2025-01-15");
  const newRule={...rule,weekdays:[0,1]};
  assert.ok(await repo.updateItem(next.id,{title:"Nueva rutina",scheduledDate:"2025-01-13"},undefined,"future",newRule));
  assert.equal(await row("2025-01-15"),undefined);
  assert.equal((await repo.getItem(oldWed.id)).recurrenceSuppressed,true);
  const tue=await row("2025-01-14");assert.equal(tue.title,"Nueva rutina");
  assert.ok(await repo.trashItem(tue.id,"future"));
  assert.equal(await row("2025-01-14"),undefined);
  assert.equal(await row("2025-01-20"),undefined);
  assert.ok((await repo.getItem(tue.id)).seriesDeletionId);
  assert.ok(await repo.restoreTrashedItem(tue.id));
  assert.equal((await row("2025-01-14")).id,tue.id);
  assert.ok(await row("2025-01-20"));
  assert.equal((await row(start)).completedAt?.toISOString(),completed);
  // Individual exceptions can move without recreating their original date.
  assert.ok(await repo.updateItem(wed.id,{title:"Excepción",scheduledDate:"2025-01-09",scheduledTime:"19:00"}));
  assert.equal(await row("2025-01-08"),undefined);
  assert.equal((await row("2025-01-09")).id,wed.id);
  assert.ok(await repo.trashItem(mon.id,"all"));
  assert.equal(await row(start),undefined);
  assert.equal(await row("2025-01-21"),undefined);
  assert.ok(await repo.restoreTrashedItem(mon.id));
  assert.equal((await row(start)).completedAt?.toISOString(),completed);
 }finally{await pg.close();}
});
