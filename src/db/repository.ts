import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { categories, items, preferences, users } from "./schema";

type Database = Pick<PgDatabase<PgQueryResultHKT, typeof schema>, "insert" | "select" | "update">;
export type Owner = { id: string; name?: string | null; email?: string | null };
type CreateItem = Pick<schema.ItemInsert, "title" | "notes" | "hasCheckbox" | "isEvent" | "priority" | "categoryId" | "scheduledTime"> & (
  { scheduledDate: string; flexibleList?: never } |
  { scheduledDate?: never; flexibleList?: NonNullable<schema.ItemInsert["flexibleList"]> }
);

// Internal data layer. In application code, construct only from a verified server session.
export function ownerRepository(db: Database, owner: Owner) {
  if (!owner.id.startsWith("google:") || owner.id.length <= 7) throw new Error("Identidad inválida.");
  const ownedItem = (id: string) => and(eq(items.ownerId, owner.id), eq(items.id, id));
  return {
    async ensureAccount() {
      const profile = { name: owner.name ?? null, email: owner.email ?? null };
      await db.insert(users).values({ id: owner.id, ...profile }).onConflictDoUpdate({
        target: users.id, set: { ...profile, updatedAt: new Date() },
        setWhere: sql`${users.name} IS DISTINCT FROM ${profile.name} OR ${users.email} IS DISTINCT FROM ${profile.email}`,
      });
      await db.insert(preferences).values({ ownerId: owner.id }).onConflictDoNothing();
    },
    async getPreferences() {
      const [row] = await db.select().from(preferences).where(eq(preferences.ownerId, owner.id));
      return row;
    },
    async updatePreferences(patch: Pick<Partial<typeof preferences.$inferInsert>, "defaultPriority" | "defaultList" | "sortMode" | "weekStart" | "snoozeMinutes" | "timezone" | "pushEnabled" | "notificationSound">) {
      // Explicit allowlist: do not spread arbitrary request properties into SQL.
      const { defaultPriority, defaultList, sortMode, weekStart, snoozeMinutes, timezone, pushEnabled, notificationSound } = patch;
      const [row] = await db.update(preferences).set({ defaultPriority, defaultList, sortMode, weekStart, snoozeMinutes, timezone, pushEnabled, notificationSound, updatedAt: new Date() }).where(eq(preferences.ownerId, owner.id)).returning();
      return row;
    },
    async createCategory(input: { name: string; color: string; icon: string }) {
      const [row] = await db.insert(categories).values({ ownerId: owner.id, name: input.name.trim(), color: input.color, icon: input.icon }).returning();
      return row;
    },
    async createItem(input: CreateItem) {
      const [row] = await db.insert(items).values({
        ownerId: owner.id, title: input.title.trim(), notes: input.notes,
        hasCheckbox: input.hasCheckbox, isEvent: input.isEvent, priority: input.priority,
        categoryId: input.categoryId, scheduledTime: input.scheduledTime,
        scheduledDate: input.scheduledDate ?? null,
        flexibleList: input.scheduledDate ? null : input.flexibleList ?? "week",
      }).returning();
      return row;
    },
    async getItem(id: string) {
      const [row] = await db.select().from(items).where(ownedItem(id));
      return row;
    },
    async listActiveItems() {
      return db.select().from(items).where(and(eq(items.ownerId, owner.id), isNull(items.archivedAt), isNull(items.deletedAt)))
        .orderBy(asc(sql`${items.completedAt} IS NOT NULL`), asc(items.manualOrder), desc(items.createdAt), asc(items.id));
    },
    async setCompletedAt(id: string, completedAt: Date | null) {
      const [row] = await db.update(items).set({ completedAt, updatedAt: new Date() })
        .where(and(ownedItem(id), eq(items.hasCheckbox, true), isNull(items.deletedAt), isNull(items.archivedAt))).returning();
      return row;
    },
  };
}
