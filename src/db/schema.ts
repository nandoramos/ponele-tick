import type { ReminderConfig } from "../lib/reminders/config";
import type { SeriesVersion, SeriesCancellation } from "../lib/recurrence/series";
import type { RecurrenceRule } from "../lib/recurrence/rules";
import { sql } from "drizzle-orm";
import { boolean, check, date, foreignKey, index, integer, jsonb, pgEnum, pgTable, text, time, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const planningList = pgEnum("planning_list", ["week", "month", "someday"]);
export const priority = pgEnum("priority", ["high", "medium", "low"]);
export const sortMode = pgEnum("sort_mode", ["manual", "priority"]);
export const weekStart = pgEnum("week_start", ["monday", "sunday"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable("users", {
  id: text("id").primaryKey(), // google:<providerAccountId>, never a client-supplied email
  name: text("name"),
  email: text("email"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [check("users_google_identity", sql`length(${t.id}) > 7 AND left(${t.id}, 7) = 'google:'`)]);

export const preferences = pgTable("preferences", {
  ownerId: text("owner_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  defaultPriority: priority("default_priority").notNull().default("medium"),
  defaultList: planningList("default_list").notNull().default("week"),
  sortMode: sortMode("sort_mode").notNull().default("manual"),
  listSortModes: jsonb("list_sort_modes").$type<Record<string, "manual" | "priority">>().notNull().default({}),
  weekStart: weekStart("week_start").notNull().default("monday"),
  snoozeMinutes: integer("snooze_minutes").notNull().default(60),
  timezone: text("timezone"),
  pushEnabled: boolean("push_enabled").notNull().default(false),
  notificationSound: boolean("notification_sound").notNull().default(true),
  categoriesInitialized: boolean("categories_initialized").notNull().default(false),
  updatedAt: updatedAt(),
}, (t) => [check("preferences_positive_snooze", sql`${t.snoozeMinutes} > 0`)]);

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").notNull(),
  icon: text("icon").notNull(),
  manualOrder: integer("manual_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("categories_owner_id_unique").on(t.ownerId, t.id),
  index("categories_owner_order_idx").on(t.ownerId, t.manualOrder),
  check("categories_nonblank_name", sql`length(btrim(${t.name})) > 0`),
]);

export const recurrenceSeries = pgTable("recurrence_series", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id, {onDelete:"cascade"}),
  title: text("title").notNull(),
  notes: text("notes"),
  hasCheckbox:boolean("has_checkbox").notNull().default(true),
  isEvent:boolean("is_event").notNull().default(false),
  categoryId:uuid("category_id"),
  priority:priority("priority").notNull().default("medium"),
  startDate:date("start_date",{mode:"string"}).notNull(),
  scheduledTime:time("scheduled_time"),
  rule:jsonb("rule").$type<RecurrenceRule>().notNull(),
  reminders:jsonb("reminders").$type<ReminderConfig[]>().notNull().default([]),
  versions:jsonb("versions").$type<SeriesVersion[]>().notNull().default([]),
  cancellations:jsonb("cancellations").$type<SeriesCancellation[]>().notNull().default([]),
  archivedAt:timestamp("archived_at",{withTimezone:true}),
  archivedFrom:date("archived_from",{mode:"string"}),
  excludedDates:jsonb("excluded_dates").$type<string[]>().notNull().default([]),
  pausedRanges:jsonb("paused_ranges").$type<{from:string;until:string}[]>().notNull().default([]),
  notificationNotBefore:timestamp("notification_not_before",{withTimezone:true}),
  createdAt:createdAt(), updatedAt:updatedAt(),
}, t=>[
  unique("series_owner_id_unique").on(t.ownerId,t.id),
  foreignKey({name:"series_owner_category_fk",columns:[t.ownerId,t.categoryId],foreignColumns:[categories.ownerId,categories.id]}),
  index("series_owner_start_idx").on(t.ownerId,t.startDate),
]);

// Each row is a concrete item/appearance. Recurrences retain the original
// occurrence date and series relation; completion remains per row.
export const items = pgTable("items", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  seriesId: uuid("series_id"),
  occurrenceDate: date("occurrence_date", {mode:"string"}),
  recurrenceException: boolean("recurrence_exception").notNull().default(false),
  recurrenceSuppressed: boolean("recurrence_suppressed").notNull().default(false),
  seriesDeletionId: uuid("series_deletion_id"),
  archiveBatchId: uuid("archive_batch_id"),
  notificationNotBefore:timestamp("notification_not_before",{withTimezone:true}),
  reminders:jsonb("reminders").$type<ReminderConfig[]>().notNull().default([]),
  title: text("title").notNull(),
  notes: text("notes"),
  hasCheckbox: boolean("has_checkbox").notNull().default(true),
  isEvent: boolean("is_event").notNull().default(false),
  categoryId: uuid("category_id"),
  priority: priority("priority").notNull().default("medium"),
  scheduledDate: date("scheduled_date", { mode: "string" }),
  flexibleList: planningList("flexible_list").default("week"),
  scheduledTime: time("scheduled_time"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  manualOrder: integer("manual_order").notNull().default(0),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("items_owner_id_unique").on(t.ownerId, t.id),
  unique("items_series_date_unique").on(t.seriesId,t.occurrenceDate),
  foreignKey({name:"items_owner_series_fk",columns:[t.ownerId,t.seriesId],foreignColumns:[recurrenceSeries.ownerId,recurrenceSeries.id]}),
  check("items_series_occurrence_pair",sql`(${t.seriesId} IS NULL) = (${t.occurrenceDate} IS NULL)`),
  // A category from a different owner is rejected even if its UUID is known.
  // Category removal must first clear categoryId on that owner's items.
  foreignKey({ name: "items_owner_category_fk", columns: [t.ownerId, t.categoryId], foreignColumns: [categories.ownerId, categories.id] }),
  check("items_nonblank_title", sql`length(btrim(${t.title})) > 0`),
  check("items_exactly_one_planning", sql`(${t.scheduledDate} IS NULL) <> (${t.flexibleList} IS NULL)`),
  index("items_owner_date_idx").on(t.ownerId, t.scheduledDate),
  index("items_owner_list_idx").on(t.ownerId, t.flexibleList),
  index("items_owner_category_idx").on(t.ownerId, t.categoryId),
]);

export type Item = typeof items.$inferSelect;
export type ItemInsert = typeof items.$inferInsert;

export const pushSubscriptions=pgTable("push_subscriptions",{
 id:uuid("id").defaultRandom().primaryKey(),
 ownerId:text("owner_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
 deviceId:uuid("device_id").notNull(),
 endpoint:text("endpoint").notNull(),
 p256dh:text("p256dh").notNull(),
 auth:text("auth").notNull(),
 revokedAt:timestamp("revoked_at",{withTimezone:true}),
 createdAt:createdAt(),updatedAt:updatedAt(),
},t=>[
 unique("push_owner_id_unique").on(t.ownerId,t.id),
 uniqueIndex("push_active_device_unique").on(t.deviceId).where(sql`${t.revokedAt} IS NULL`),
 uniqueIndex("push_active_endpoint_unique").on(t.endpoint).where(sql`${t.revokedAt} IS NULL`),
 index("push_owner_idx").on(t.ownerId),
]);
export const reminderDeliveries=pgTable("reminder_deliveries",{
 id:uuid("id").defaultRandom().primaryKey(),
 ownerId:text("owner_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
 subscriptionId:uuid("subscription_id").notNull(),
 deviceId:uuid("device_id").notNull(),
 itemId:uuid("item_id").notNull(),
 reminderId:uuid("reminder_id").notNull(),
 dueAt:timestamp("due_at",{withTimezone:true}).notNull(),
 status:text("status").$type<"claimed"|"sent"|"failed">().notNull().default("claimed"),
 createdAt:createdAt(),updatedAt:updatedAt(),
},t=>[
 foreignKey({name:"delivery_owner_subscription_fk",columns:[t.ownerId,t.subscriptionId],foreignColumns:[pushSubscriptions.ownerId,pushSubscriptions.id]}).onDelete("cascade"),
 foreignKey({name:"delivery_owner_item_fk",columns:[t.ownerId,t.itemId],foreignColumns:[items.ownerId,items.id]}).onDelete("cascade"),
 unique("delivery_once_unique").on(t.ownerId,t.deviceId,t.itemId,t.reminderId,t.dueAt),
 index("delivery_owner_idx").on(t.ownerId),
]);
