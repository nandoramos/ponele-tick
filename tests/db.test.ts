import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { ownerRepository } from "../src/db/repository";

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

    const category = await alice.createCategory({ name: "Facu", color: "#38bdf8", icon: "heart" });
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
  } finally {
    await pg.close();
  }
});
