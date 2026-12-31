import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { toTaskRow } from "../src/lib/tasks/rows";

test("recurrencias: apariciones independientes, idempotentes y protegidas", async () => {
  const pg=new PGlite();
  const db=drizzle(pg,{schema});
  try {
    await migrate(db,{migrationsFolder:"./drizzle"});
    const alice=ownerRepository(db,{id:"google:recurrence"});
    const bob=ownerRepository(db,{id:"google:other"});
    await alice.ensureAccount(); await bob.ensureAccount();
    const day="2025-01-06";
    const category=(await alice.listCategories())[0];
    const series=await alice.createRecurringItem({title:"Ejercicio",scheduledDate:day,categoryId:category.id},{frequency:"weekly",interval:1,weekdays:[0,2,4],monthMode:"day",monthDay:6,ordinal:1,ordinalWeekday:0,end:{type:"count",count:3}});
    const [mon]=await alice.listActiveItems({date:day});
    const [wed]=await alice.listActiveItems({date:"2025-01-08"});
    const [fri]=await alice.listActiveItems({date:"2025-01-10"});
    assert.equal(mon.seriesId,series.id); assert.notEqual(mon.id,wed.id); assert.notEqual(wed.id,fri.id);
    assert.equal((await alice.listActiveItems({date:day}))[0].id,mon.id);
    assert.deepEqual((await alice.listDateRange(day,"2025-01-12")).map(t=>t.id),[mon.id,wed.id,fri.id]);
    assert.equal((await alice.listActiveItems({date:"2025-01-13"})).length,0);
    assert.ok(await alice.setItemCompleted(mon.id,true));
    assert.equal((await alice.getItem(wed.id)).completedAt,null);
    assert.equal(await alice.moveItem(wed.id,{list:"week"}),false);
    assert.equal((await bob.listActiveItems({date:day})).length,0);
    assert.equal(await bob.getSeries(series.id),undefined);
    await alice.trashItem(wed.id);
    assert.equal((await alice.listActiveItems({date:"2025-01-08"})).length,0);
    await alice.createRecurringItem({title:"Futura",scheduledDate:"2099-01-01",categoryId:category.id},{frequency:"daily",interval:1,weekdays:[0],monthMode:"day",monthDay:1,ordinal:1,ordinalWeekday:0,end:{type:"never"}});
    const [future]=await alice.listActiveItems({date:"2099-01-01"});
    assert.equal(await alice.setItemCompleted(future.id,true),undefined);
    assert.equal(toTaskRow(future,"2026-12-30").canComplete,false);
    assert.ok(!(await alice.listCategoryItems(category.id)).some(t=>t.id===future.id));
    await alice.removeCategory(category.id);
    assert.equal((await alice.listActiveItems({date:"2099-01-02"}))[0].categoryId,null);
  } finally {await pg.close();}
});
