import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";
import { parseSearchFilters } from "../src/lib/tasks/search";

test("buscar nombre, notas, filtros combinados, estado, papelera y aislamiento",async()=>{
 const pg=new PGlite();const db=drizzle(pg,{schema});
 try{
  await migrate(db,{migrationsFolder:"./drizzle"});
  const alice=ownerRepository(db,{id:"google:search-a"}),bob=ownerRepository(db,{id:"google:search-b"});
  await alice.ensureAccount();await bob.ensureAccount();
  const cat=(await alice.listCategories())[0];
  const a=await alice.createItem({title:"Comprar",notes:"Maderas de pino",categoryId:cat.id,priority:"high",scheduledDate:"2025-02-01"});
  const b=await alice.createItem({title:"Maderas",priority:"low",flexibleList:"week"});
  const c=await alice.createItem({title:"Maderas",priority:"high",scheduledDate:"2025-02-02",categoryId:cat.id});
  await alice.setItemCompleted(c.id,true);
  const d=await alice.createItem({title:"Maderas eliminadas"});await alice.trashItem(d.id);
  await bob.createItem({title:"Maderas privadas"});
  const event=await alice.createItem({title:"Maderas evento",hasCheckbox:false,scheduledDate:"2025-02-03"});
  const search=async(query:Record<string,unknown>)=>(await alice.searchItems(parseSearchFilters(query)));
  assert.deepEqual(new Set((await search({q:"MADERAS"})).map(t=>t.id)),new Set([a.id,b.id,c.id,event.id]));
  assert.equal((await search({q:"de pino"}))[0].id,a.id);
  assert.deepEqual((await search({q:"maderas",categoria:cat.id,prioridad:"high",estado:"pending",desde:"2025-02-01",hasta:"2025-02-05"})).map(t=>t.id),[a.id]);
  assert.deepEqual((await search({q:"maderas",categoria:"none",lista:"week"})).map(t=>t.id),[b.id]);
  assert.deepEqual((await search({q:"maderas",estado:"done"})).map(t=>t.id),[c.id]);
  assert.deepEqual((await search({estado:"no-checkbox"})).map(t=>t.id),[event.id]);
  assert.equal((await search({q:"%"})).length,0);
  assert.equal((await search({q:"maderas"})).at(-1)?.id,c.id);
 }finally{await pg.close();}
});
