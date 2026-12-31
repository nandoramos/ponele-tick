import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { toTaskRow, orderTaskRows, pendingCount } from "../src/lib/tasks/rows";
import { eq } from "drizzle-orm";
import { defaultTaskSettings, parseTaskInput, localDate, planningPath, parseLocalDateTime, localDateTime } from "../src/lib/tasks/input";

test("migración reproducible y persistencia con aislamiento entre dos cuentas", async () => {
  const pg = new PGlite();
  const db = drizzle(pg, { schema });
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    await migrate(db, { migrationsFolder: "./drizzle" });
    const alice = ownerRepository(db, { id: "google:alice", email: "same@example.test" });
    const bob = ownerRepository(db, { id: "google:bob", email: "same@example.test" });
    await alice.ensureAccount();
    await bob.ensureAccount();
    assert.equal((await alice.getPreferences()).snoozeMinutes, 60);
    assert.equal((await bob.getPreferences()).weekStart, "monday");
    await alice.updatePreferences({ snoozeMinutes: 30, sortMode: "priority" });
    await alice.ensureAccount();
    assert.equal((await alice.getPreferences()).snoozeMinutes, 30);
    assert.equal((await bob.getPreferences()).snoozeMinutes, 60);
    assert.equal((await bob.getPreferences()).sortMode, "manual");

    assert.deepEqual((await alice.listCategories()).map(c => c.name), ["Casa", "Deporte", "Trabajo", "Personal", "Facu"]);
    assert.equal((await bob.listCategories()).length, 5);
    assert.notEqual((await alice.listCategories())[0].id, (await bob.listCategories())[0].id);
    const category = (await alice.listCategories()).find(c => c.name === "Facu")!;
    await alice.ensureAccount();
    assert.equal((await alice.listCategories()).length, 5);
    const quick = await alice.createItem({ title: "  Comprar maderas  " });
    assert.equal(quick.title, "Comprar maderas");
    assert.equal(quick.priority, "medium");
    assert.equal(quick.flexibleList, "week");
    assert.equal(quick.scheduledDate, null);
    assert.equal(quick.hasCheckbox, true);
    assert.equal(quick.completedAt, null);
    assert.equal(quick.categoryId, null);
    const monday = await alice.createItem({ title: "Médico", scheduledDate: "2026-12-28", scheduledTime: "13:30", hasCheckbox: true, isEvent: true, categoryId: category.id });
    const wednesday = await alice.createItem({ title: "Médico", scheduledDate: "2026-12-30", isEvent: true });
    const month = await alice.createItem({ title: "Plan mensual", flexibleList: "month" });
    const someday = await alice.createItem({ title: "Algún día", flexibleList: "someday", hasCheckbox: false, isEvent: true });
    const privateBob = await bob.createItem({ title: "Privada de Bob" });
    assert.equal(monday.flexibleList, null);
    assert.equal(monday.scheduledDate, "2026-12-28");
    assert.equal(monday.hasCheckbox, true);
    assert.equal(monday.isEvent, true);
    assert.equal(month.flexibleList, "month");
    assert.equal(someday.flexibleList, "someday");
    assert.equal(someday.hasCheckbox, false);

    // A completion timestamp is independent from the scheduled date and other appearances.
    const real = new Date("2026-12-30T16:35:00Z");
    assert.equal((await alice.setCompletedAt(monday.id, real))?.completedAt?.toISOString(), real.toISOString());
    assert.equal((await alice.getItem(monday.id))?.scheduledDate, "2026-12-28");
    assert.equal((await alice.getItem(wednesday.id))?.completedAt, null);
    assert.equal((await alice.listActiveItems()).at(-1)?.id, monday.id);
    assert.equal(await bob.getItem(monday.id), undefined);
    assert.equal(await alice.getItem(privateBob.id), undefined);
    assert.equal(await bob.setCompletedAt(monday.id, null), undefined);
    assert.equal((await alice.getItem(monday.id))?.completedAt?.toISOString(), real.toISOString());
    assert.equal(await alice.setCompletedAt(someday.id, real), undefined);
    assert.deepEqual((await bob.listActiveItems()).map(row => row.id), [privateBob.id]);
    assert.equal((await alice.setCompletedAt(monday.id, null))?.completedAt, null);

    await assert.rejects(bob.createItem({ title: "Categoría ajena", categoryId: category.id }), /Failed query/);
    await assert.rejects(alice.createItem({ title: "   " }), /Failed query/);
    await assert.rejects(db.insert(schema.items).values({ ownerId: "google:alice", title: "Inválida", scheduledDate: "2026-12-30", flexibleList: "week" }), /Failed query/);
    await assert.rejects(db.insert(schema.items).values({ ownerId: "google:alice", title: "Inválida", scheduledDate: null, flexibleList: null }), /Failed query/);
    assert.equal((await alice.getItem(quick.id))?.flexibleList, "week");
    await alice.updatePreferences({ defaultList: "month", defaultPriority: "high" });
    const custom = await alice.createItem({ title: "Con preferencias" });
    assert.equal(custom.flexibleList, "month");
    assert.equal(custom.priority, "high");
    const context = await alice.createItem({ title: "Contexto", scheduledDate: "2026-12-31", priority: "low" });
    assert.equal(context.scheduledDate, "2026-12-31");
    assert.equal(context.flexibleList, null);
    assert.equal(context.priority, "low");
    assert.deepEqual((await alice.listActiveItems({ date: "2026-12-31" })).map(t => t.id), [context.id]);
    assert.ok((await alice.listActiveItems({ list: "month" })).some(t => t.id === custom.id));
    assert.equal((await bob.listActiveItems({ list: "month" })).length, 0);
  } finally {
    await pg.close();
  }
});

test("validación del formulario y contexto de captura rápida", () => {
  const data = (values: Record<string, string | undefined>) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(values)) if (value !== undefined) form.set(key, value);
    return form;
  };
  const quick = parseTaskInput(data({title: "  Gotas  "}), defaultTaskSettings, true);
  assert.ok(quick.ok);
  assert.equal(quick.task.title, "Gotas");
  assert.equal(quick.task.flexibleList, "week");
  assert.equal(quick.task.priority, "medium");
  assert.equal(quick.task.hasCheckbox, true);
  assert.equal(quick.task.categoryId, null);
  const event = parseTaskInput(data({ title: "Médico", planning: "date", date: "2026-12-31", time: "13:30", priority: "high", categoryId: "11111111-1111-1111-1111-111111111111", checkboxConfigured: "1", isEvent: "on", hasCheckbox: "on", notes: "  Llevar estudios  " }), { defaultList: "month", defaultPriority: "low" }, false);
  assert.ok(event.ok);
  assert.equal(event.task.scheduledDate, "2026-12-31");
  assert.equal(event.task.scheduledTime, "13:30");
  assert.equal(event.task.hasCheckbox, true);
  assert.equal(event.task.isEvent, true);
  assert.equal(event.task.priority, "high");
  assert.equal(event.task.notes, "Llevar estudios");
  assert.equal(planningPath(event.planning, "2026-12-30"), "/calendario?fecha=2026-12-31");
  const noCheck = parseTaskInput(data({title: "Evento sin tick", checkboxConfigured: "1", isEvent: "on"}), {defaultList: "someday", defaultPriority: "low"}, false);
  assert.ok(noCheck.ok);
  assert.equal(noCheck.task.hasCheckbox, false);
  assert.equal(noCheck.task.isEvent, true);
  assert.equal(noCheck.task.flexibleList, "someday");
  assert.equal(noCheck.task.priority, "low");
  for (const invalid of [
    {title:"   "}, {title:"A", planning:"date", date:"2026-02-30"},
    {title:"A", time:"25:00"}, {title:"A", priority:"invalid"}, {title:"A", categoryId:"not-uuid"},
  ]) assert.equal(parseTaskInput(data(invalid), defaultTaskSettings, true).ok, false);
  assert.equal(localDate("America/Montevideo", new Date("2026-12-31T01:00:00Z")), "2026-12-30");
});

test("ticks reversibles, orden, timestamp idempotente y permisos de propietario", async () => {
  const pg = new PGlite();
  try {
    const db = drizzle(pg, { schema });
    await migrate(db, { migrationsFolder: "./drizzle" });
    const owner = ownerRepository(db, { id: "google:owner" });
    const stranger = ownerRepository(db, { id: "google:stranger" });
    await owner.ensureAccount();
    await stranger.ensureAccount();
    const first = await owner.createItem({ title: "Pendiente", flexibleList: "week" });
    const event = await owner.createItem({ title: "Evento sin tick", hasCheckbox: false, isEvent: true, flexibleList: "week" });
    const second = await owner.createItem({ title: "Otro", hasCheckbox: true, isEvent: true, flexibleList: "week" });
    const rows = () => owner.listActiveItems({ list: "week" });
    assert.equal(pendingCount((await rows()).map(task=>toTaskRow(task))), 2);
    const marked = await owner.setItemCompleted(second.id, true);
    assert.ok(marked?.completedAt);
    assert.ok(Math.abs(Date.now() - marked.completedAt.getTime()) < 10000);
    const repeated = await owner.setItemCompleted(second.id, true);
    assert.equal(repeated?.completedAt?.toISOString(), marked.completedAt.toISOString());
    assert.equal((await rows()).at(-1)?.id, second.id);
    assert.equal(orderTaskRows((await rows()).map(task=>toTaskRow(task))).at(-1)?.id, second.id);
    assert.equal(pendingCount((await rows()).map(task=>toTaskRow(task))), 1);
    assert.equal((await owner.getActiveItem(second.id))?.completedAt?.toISOString(), marked.completedAt.toISOString());
    assert.equal(await stranger.getActiveItem(second.id), undefined);
    assert.equal(await stranger.setItemCompleted(second.id, false), undefined);
    assert.equal(await owner.setItemCompleted(event.id, true), undefined);
    await owner.setItemCompleted(first.id, true);
    assert.equal(pendingCount((await rows()).map(task=>toTaskRow(task))), 0);
    await owner.setItemCompleted(second.id, false);
    assert.equal((await owner.getActiveItem(second.id))?.completedAt, null);
    assert.equal(pendingCount((await rows()).map(task=>toTaskRow(task))), 1);
    assert.equal((await rows()).at(-1)?.id, first.id);
    await db.update(schema.items).set({ archivedAt: new Date() }).where(eq(schema.items.id, second.id));
    assert.equal(await owner.setItemCompleted(second.id, true), undefined);
    assert.equal(await owner.getActiveItem(second.id), undefined);
  } finally {
    await pg.close();
  }
});

test("edición, duplicación, papelera y cambios de período", async () => {
  const pg = new PGlite();
  try {
    const db = drizzle(pg,{schema});
    await migrate(db,{migrationsFolder:"./drizzle"});
    const owner = ownerRepository(db,{id:"google:editor"});
    const other = ownerRepository(db,{id:"google:other"});
    await owner.ensureAccount(); await other.ensureAccount();
    const task = await owner.createItem({title:"Original", scheduledDate:"2026-12-31", notes:"uno"});
    await owner.setItemCompleted(task.id,true);
    const corrected = parseLocalDateTime("2026-12-30T20:30","America/Montevideo");
    assert.equal(corrected?.toISOString(),"2026-12-30T23:30:00.000Z");
    assert.equal(localDateTime(corrected!, "America/Montevideo"),"2026-12-30T20:30");
    assert.equal(parseLocalDateTime("2026-02-30T20:30","America/Montevideo"),null);
    assert.equal(await other.updateItem(task.id,{title:"Ajeno"}),undefined);
    assert.equal(await other.duplicateItem(task.id),undefined);
    assert.equal(await other.trashItem(task.id),undefined);
    const changed=await owner.updateItem(task.id,{title:"Editada",scheduledDate:"2026-12-31",notes:"dos\ntres",priority:"high",hasCheckbox:true,isEvent:true},corrected!);
    assert.equal(changed?.completedAt?.toISOString(),corrected?.toISOString());
    assert.equal(changed?.scheduledDate,"2026-12-31");
    assert.equal(changed?.notes,"dos\ntres");
    const duplicate=await owner.duplicateItem(task.id);
    assert.notEqual(duplicate?.id,task.id);
    assert.equal(duplicate?.completedAt,null);
    assert.equal(duplicate?.scheduledDate,"2026-12-31");
    assert.equal(duplicate?.isEvent,true);
    const week=await owner.createItem({title:"Semana",flexibleList:"week"});
    const month=await owner.createItem({title:"Mes",flexibleList:"month"});
    const before=localDate("America/Montevideo",new Date("2026-12-31T23:00:00Z"));
    const after=localDate("America/Montevideo",new Date("2027-01-01T03:00:00Z"));
    assert.equal(before,"2026-12-31");assert.equal(after,"2027-01-01");
    assert.equal((await owner.listActiveItems({date:before})).length,2);
    assert.equal((await owner.listActiveItems({date:after})).length,0);
    assert.deepEqual((await owner.listActiveItems({list:"week"})).map(t=>t.id),[week.id]);
    assert.deepEqual((await owner.listActiveItems({list:"month"})).map(t=>t.id),[month.id]);
    const moved=await owner.updateItem(task.id,{title:"Editada",flexibleList:"someday",hasCheckbox:true});
    assert.equal(moved?.completedAt?.toISOString(),corrected?.toISOString());
    assert.equal(moved?.flexibleList,"someday");
    await owner.trashItem(task.id);
    assert.equal(await owner.getActiveItem(task.id),undefined);
    assert.ok((await owner.getItem(task.id))?.deletedAt);
  } finally { await pg.close(); }
});

test("orden independiente por lista, prioridad, arrastre y conservación de ocultos",async()=>{
  const pg=new PGlite();
  try{
    const db=drizzle(pg,{schema});await migrate(db,{migrationsFolder:"./drizzle"});
    const owner=ownerRepository(db,{id:"google:sorter"}), other=ownerRepository(db,{id:"google:sort-other"});
    await owner.ensureAccount();await other.ensureAccount();
    const a=await owner.createItem({title:"A",priority:"high",flexibleList:"week"});
    const b=await owner.createItem({title:"B",priority:"low",flexibleList:"week"});
    const c=await owner.createItem({title:"C",priority:"medium",flexibleList:"week"});
    const done=await owner.createItem({title:"Hecha",flexibleList:"week"});
    await owner.setItemCompleted(done.id,true);
    const ids=async()=>orderTaskRows((await owner.listActiveItems({list:"week"})).map(task=>toTaskRow(task))).map(t=>t.id);
    assert.deepEqual(await ids(),[c.id,b.id,a.id,done.id]);
    await owner.setListSortMode({list:"week"},"priority");
    assert.equal((await owner.getPreferences()).listSortModes["list:week"],"priority");
    assert.equal((await owner.getPreferences()).listSortModes["list:month"],undefined);
    assert.equal((await other.getPreferences()).listSortModes["list:week"],undefined);
    assert.deepEqual(orderTaskRows((await owner.listActiveItems({list:"week"})).map(task=>toTaskRow(task)),"priority").map(t=>t.id),[a.id,c.id,b.id,done.id]);
    await owner.setListSortMode({list:"week"},"manual");
    assert.deepEqual(await ids(),[c.id,b.id,a.id,done.id]);
    assert.equal(await owner.moveItem(a.id,{list:"week"},c.id,false),true);
    assert.deepEqual(await ids(),[a.id,c.id,b.id,done.id]);
    assert.equal(await owner.moveItem(a.id,{list:"week"},done.id,true),false);
    assert.equal(await other.moveItem(a.id,{list:"month"}),false);
    assert.equal(await owner.moveItem(done.id,{list:"month"}),true);
    assert.ok((await owner.getActiveItem(done.id))?.completedAt);
    assert.equal((await owner.getActiveItem(done.id))?.flexibleList,"month");
    const fresh=await owner.createItem({title:"Nueva",flexibleList:"week"});
    assert.deepEqual(await ids(),[fresh.id,a.id,c.id,b.id]);
    assert.equal(await owner.moveItem(b.id,{date:"2027-01-02"}),true);
    assert.equal((await owner.getActiveItem(b.id))?.scheduledDate,"2027-01-02");
    assert.equal((await owner.getActiveItem(b.id))?.flexibleList,null);
  }finally{await pg.close();}
});


test("categorías: editar, ordenar, eliminar conserva los elementos y aísla cuentas",async()=>{
  const pg=new PGlite();
  try{
    const db=drizzle(pg,{schema});await migrate(db,{migrationsFolder:"./drizzle"});
    const a=ownerRepository(db,{id:"google:cat-a"}),b=ownerRepository(db,{id:"google:cat-b"});
    await a.ensureAccount();await b.ensureAccount();
    const initial=await a.listCategories();assert.equal(initial.length,5);
    const c=await a.createCategory({name:"Viajes",color:"#123456",icon:"car"});
    assert.equal((await a.listCategories()).at(-1)?.id,c.id);
    const t=await a.createItem({title:"Reservar",categoryId:c.id,flexibleList:"month"});
    assert.deepEqual((await a.listCategoryItems(c.id)).map(row=>row.id),[t.id]);
    assert.equal((await b.listCategoryItems(c.id)).length,0);
    assert.equal(await b.updateCategory(c.id,{name:"Ajena",color:"#123456",icon:"car"}),undefined);
    assert.equal(await b.removeCategory(c.id),false);
    assert.equal(await b.reorderCategory(c.id,(await b.listCategories())[0].id,false),false);
    const edited=await a.updateCategory(c.id,{name:"Vacaciones",color:"#abcdef",icon:"star"});
    assert.equal(edited?.name,"Vacaciones");
    assert.equal(await a.reorderCategory(c.id,initial[0].id,false),true);
    assert.equal((await a.listCategories())[0].id,c.id);
    await a.setItemCompleted(t.id,true);
    assert.equal(await a.removeCategory(c.id),true);
    const preserved=await a.getActiveItem(t.id);assert.equal(preserved?.categoryId,null);assert.equal(preserved?.flexibleList,"month");assert.ok(preserved?.completedAt);
    assert.deepEqual((await a.listCategoryItems(null)).map(row=>row.id),[t.id]);
    await a.removeCategory(initial[0].id);await a.ensureAccount();assert.equal((await a.listCategories()).length,4);
  }finally{await pg.close();}
});
