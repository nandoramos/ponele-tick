import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { defaultRule } from "../src/lib/recurrence/rules";

test("papelera restaura datos, elimina definitivamente y no recrea recurrencias purgadas",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try{
  await migrate(db,{migrationsFolder:"./drizzle"});
  const alice=ownerRepository(db,{id:"google:trash-a"}),bob=ownerRepository(db,{id:"google:trash-b"});
  await alice.ensureAccount();await bob.ensureAccount();
  const cat=(await alice.listCategories())[0];
  const task=await alice.createItem({title:"Tarea",categoryId:cat.id,scheduledDate:"2025-02-01"});
  await alice.setItemCompleted(task.id,true);const tick=(await alice.getItem(task.id)).completedAt?.toISOString();
  await alice.trashItem(task.id);assert.equal(await alice.getActiveItem(task.id),undefined);
  assert.equal((await bob.listTrashed()).length,0);assert.equal(await bob.purgeTrash(task.id),false);
  await alice.removeCategory(cat.id);assert.ok(await alice.restoreTrashedItem(task.id));
  assert.equal((await alice.getItem(task.id)).categoryId,null);assert.equal((await alice.getItem(task.id)).completedAt?.toISOString(),tick);
  assert.equal(await alice.purgeTrash(task.id),false);
  const start="2025-01-01";
  const series=await alice.createRecurringItem({title:"Serie",scheduledDate:start},defaultRule(start));
  const [one]=await alice.listActiveItems({date:start});await alice.trashItem(one.id);
  assert.ok(await alice.restoreTrashedItem(one.id));assert.equal((await alice.listActiveItems({date:start}))[0].id,one.id);
  await alice.trashItem(one.id);assert.ok(await alice.purgeTrash(one.id));assert.equal(await alice.getItem(one.id),undefined);
  assert.equal((await alice.listActiveItems({date:start})).length,0);
  const [two]=await alice.listActiveItems({date:"2025-01-02"});assert.equal(two.seriesId,series.id);
  await alice.trashItem(two.id,"future");assert.ok(await alice.restoreTrashedItem(two.id));assert.equal((await alice.listActiveItems({date:"2025-01-02"}))[0].id,two.id);
  await alice.trashItem(two.id,"future");assert.ok(await alice.purgeTrash(two.id));assert.equal((await alice.listActiveItems({date:"2025-01-03"})).length,0);
  const series2=await alice.createRecurringItem({title:"Serie 2",scheduledDate:"2025-03-01"},defaultRule("2025-03-01"));
  const [s2]=await alice.listActiveItems({date:"2025-03-01"});await alice.trashItem(s2.id,"all");
  const other=await bob.createItem({title:"Otro"});await bob.trashItem(other.id);
  assert.ok(await alice.purgeTrash());assert.equal(await alice.getSeries(series2.id),undefined);
  assert.equal((await alice.listTrashed()).length,0);assert.equal((await bob.listTrashed()).length,1);
  assert.ok(await alice.getActiveItem(task.id));
 }finally{await pg.close();}
});
