import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { defaultRule } from "../src/lib/recurrence/rules";
import { eq } from "drizzle-orm";

test("archivo y restauración: tareas, serie, historial, pausa y sin alertas anteriores a restauración",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try{
  await migrate(db,{migrationsFolder:"./drizzle"});
  const alice=ownerRepository(db,{id:"google:archive-a"}),bob=ownerRepository(db,{id:"google:archive-b"});
  await alice.ensureAccount();await bob.ensureAccount();
  const task=await alice.createItem({title:"Archivable"});await alice.setItemCompleted(task.id,true);
  assert.ok(await alice.archiveItem(task.id));
  assert.equal(await alice.getActiveItem(task.id),undefined);
  assert.equal((await alice.listArchived()).rows[0].id,task.id);
  assert.equal((await bob.listArchived()).rows.length,0);
  assert.equal(await bob.restoreArchivedItem(task.id),false);
  assert.ok(await alice.restoreArchivedItem(task.id));assert.ok((await alice.getItem(task.id)).completedAt);
  assert.ok((await alice.getItem(task.id)).notificationNotBefore);
  const start="2025-01-01";
  const series=await alice.createRecurringItem({title:"Rutina",scheduledDate:start},defaultRule(start));
  const [past]=await alice.listActiveItems({date:start});await alice.setItemCompleted(past.id,true);
  const tick=(await alice.getItem(past.id)).completedAt?.toISOString();
  const [missed]=await alice.listActiveItems({date:"2025-06-01"});
  assert.ok(await alice.archiveItem(past.id,true));
  assert.equal((await alice.listArchived()).series[0].id,series.id);
  assert.equal((await alice.listActiveItems({date:"2099-01-01"})).length,0);
  assert.equal((await alice.listArchived()).rows.find(row=>row.id===past.id)?.completedAt?.toISOString(),tick);
  await db.update(schema.recurrenceSeries).set({archivedFrom:"2025-05-01"}).where(eq(schema.recurrenceSeries.id,series.id));
  assert.ok(await alice.restoreArchivedSeries(series.id));
  assert.equal((await alice.getItem(past.id)).completedAt?.toISOString(),tick);
  assert.equal((await alice.getItem(missed.id)).recurrenceSuppressed,true);
  assert.equal((await alice.listActiveItems({date:"2025-06-02"})).length,0);
  const [future]=await alice.listActiveItems({date:"2099-01-01"});
  assert.equal(future.seriesId,series.id);assert.ok(future.notificationNotBefore);
 }finally{await pg.close();}
});
