import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { categories, items, preferences, recurrenceSeries, users } from "./schema";
import type { SearchFilters } from "../lib/tasks/search";
import { datesBetween } from "../lib/tasks/dates";
import { localDate, planningKey, type Planning } from "../lib/tasks/input";

import { randomUUID } from "node:crypto";
import { effectiveVersion, occursOn, fieldsOf, revisedVersions, type SeriesScope, type TemplateFields } from "../lib/recurrence/series";
import { type RecurrenceRule } from "../lib/recurrence/rules";

type Database = Pick<PgDatabase<PgQueryResultHKT, typeof schema>, "insert" | "select" | "update" | "delete" | "transaction">;
export type Owner = { id: string; name?: string | null; email?: string | null };
export type CreateItem = Pick<schema.ItemInsert, "title" | "notes" | "hasCheckbox" | "isEvent" | "priority" | "categoryId" | "scheduledTime" | "reminders"> & (
  { scheduledDate: string; flexibleList?: never } |
  { scheduledDate?: never; flexibleList?: NonNullable<schema.ItemInsert["flexibleList"]> }
);

const initialCategories = [
  { name: "Casa", color: "#fbbf24", icon: "house" },
  { name: "Deporte", color: "#34d399", icon: "dumbbell" },
  { name: "Trabajo", color: "#818cf8", icon: "briefcase" },
  { name: "Personal", color: "#f472b6", icon: "user" },
  { name: "Facu", color: "#38bdf8", icon: "heart" },
] as const;

// Internal data layer. In application code, construct only from a verified server session.
export function ownerRepository(db: Database, owner: Owner) {
  if (!owner.id.startsWith("google:") || owner.id.length <= 7) throw new Error("Identidad inválida.");
  const active = and(eq(items.ownerId, owner.id), isNull(items.archivedAt), isNull(items.deletedAt), eq(items.recurrenceSuppressed,false));
  const byPlan = (plan: Planning) => "date" in plan ? eq(items.scheduledDate, plan.date) : eq(items.flexibleList, plan.list);
  const completionGroup = (completed: boolean) => sql`(${items.completedAt} IS NOT NULL) = ${completed}`;
  const newRank = (plan: Planning, completed = false) => sql<number>`coalesce((select min(i.manual_order) from items i where i.owner_id = ${owner.id} and i.deleted_at is null and i.archived_at is null and not i.recurrence_suppressed and (i.completed_at is not null) = ${completed} and ${"date" in plan ? sql`i.scheduled_date = ${plan.date}` : sql`i.flexible_list = ${plan.list}`}), 0) - 1`;
  async function ownerToday(){
    const [settings]=await db.select({timezone:preferences.timezone}).from(preferences).where(eq(preferences.ownerId,owner.id));
    return localDate(settings?.timezone??undefined);
  }
  async function materializeRange(from:string,to:string){
    const dates=datesBetween(from,to);
    if(!dates.length)return;
    await db.transaction(async tx=>{
      const series=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),lte(recurrenceSeries.startDate,to),isNull(recurrenceSeries.archivedAt))).orderBy(asc(recurrenceSeries.id)).for("update");
      const values:(Omit<typeof items.$inferInsert,"manualOrder">&{manualOrder:ReturnType<typeof newRank>})[]=[];
      for(const template of series)for(const date of dates){
        if(!occursOn(template,date)) continue;
        values.push({ownerId:owner.id,seriesId:template.id,occurrenceDate:date,...fieldsOf(effectiveVersion(template,date)),notificationNotBefore:template.notificationNotBefore,scheduledDate:date,flexibleList:null,manualOrder:newRank({date})});
      }
      for(let index=0;index<values.length;index+=250)await tx.insert(items).values(values.slice(index,index+250)).onConflictDoNothing({target:[items.seriesId,items.occurrenceDate]});
    });
  }
  const materializeDate=(date:string)=>materializeRange(date,date);

  const ownedItem = (id: string) => and(eq(items.ownerId, owner.id), eq(items.id, id));
  return {
    async ensureAccount() {
      const profile = { name: owner.name ?? null, email: owner.email ?? null };
      await db.transaction(async tx => {
      await tx.insert(users).values({ id: owner.id, ...profile }).onConflictDoUpdate({
        target: users.id, set: { ...profile, updatedAt: new Date() },
        setWhere: sql`${users.name} IS DISTINCT FROM ${profile.name} OR ${users.email} IS DISTINCT FROM ${profile.email}`,
      });
      await tx.insert(preferences).values({ ownerId: owner.id }).onConflictDoNothing();
      const claimed = await tx.update(preferences).set({ categoriesInitialized: true })
        .where(and(eq(preferences.ownerId, owner.id), eq(preferences.categoriesInitialized, false))).returning({ ownerId: preferences.ownerId });
      if (claimed.length) {
        const existing = await tx.select({ name: categories.name }).from(categories).where(eq(categories.ownerId, owner.id));
        const names = new Set(existing.map(row => row.name.toLowerCase()));
        const seeds = initialCategories.map((category, index) => ({ ...category, manualOrder: index, ownerId: owner.id }))
          .filter(category => !names.has(category.name.toLowerCase()));
        if (seeds.length) await tx.insert(categories).values(seeds);
      }
      });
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
    async listCategories() {
      return db.select({ id: categories.id, name: categories.name, color: categories.color, icon: categories.icon })
        .from(categories).where(eq(categories.ownerId, owner.id)).orderBy(asc(categories.manualOrder), asc(categories.name));
    },
    async createCategory(input: { name: string; color: string; icon: string }) {
      const [row] = await db.insert(categories).values({ ownerId: owner.id, name: input.name.trim(), color: input.color, icon: input.icon, manualOrder: sql`coalesce((select max(c.manual_order) from categories c where c.owner_id = ${owner.id}), -1) + 1` }).returning();
      return row;
    },
    async updateCategory(id: string, input: { name: string; color: string; icon: string }) {
      const [row] = await db.update(categories).set({ name:input.name.trim(), color:input.color, icon:input.icon, updatedAt:new Date() })
        .where(and(eq(categories.ownerId,owner.id),eq(categories.id,id))).returning();
      return row;
    },
    async removeCategory(id: string) {
      return db.transaction(async tx => {
        const [category] = await tx.select({id:categories.id}).from(categories).where(and(eq(categories.ownerId,owner.id),eq(categories.id,id))).for("update");
        if (!category) return false;
        await tx.update(items).set({categoryId:null,updatedAt:new Date()}).where(and(eq(items.ownerId,owner.id),eq(items.categoryId,id)));
        await tx.update(recurrenceSeries).set({categoryId:null,updatedAt:new Date()}).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.categoryId,id)));
        const seriesRows=await tx.select().from(recurrenceSeries).where(eq(recurrenceSeries.ownerId,owner.id)).for("update");
        for(const series of seriesRows) if(series.versions.some(v=>v.categoryId===id)) await tx.update(recurrenceSeries).set({versions:series.versions.map(v=>v.categoryId===id?{...v,categoryId:null}:v)}).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,series.id)));
        await tx.delete(categories).where(and(eq(categories.ownerId,owner.id),eq(categories.id,id)));
        return true;
      });
    },
    async reorderCategory(id: string, target: string, after: boolean) {
      return db.transaction(async tx => {
        await tx.select({id:users.id}).from(users).where(eq(users.id,owner.id)).for("update");
        const rows = await tx.select({id:categories.id}).from(categories).where(eq(categories.ownerId,owner.id)).orderBy(asc(categories.manualOrder),asc(categories.name),asc(categories.id));
        const ids=rows.map(row=>row.id);
        if (!ids.includes(id) || !ids.includes(target)) return false;
        if (id===target) return true;
        ids.splice(ids.indexOf(id),1); ids.splice(ids.indexOf(target)+(after?1:0),0,id);
        for(let i=0;i<ids.length;i++) await tx.update(categories).set({manualOrder:i}).where(and(eq(categories.ownerId,owner.id),eq(categories.id,ids[i])));
        return true;
      });
    },
    async listCategoryItems(id: string | null) {
      const today=await ownerToday();
      await materializeDate(today);
      return db.select().from(items).where(and(active,id===null?isNull(items.categoryId):eq(items.categoryId,id),or(isNull(items.seriesId),lte(items.scheduledDate,today))));
    },
    async searchItems(filters:SearchFilters){
      const today=await ownerToday();await materializeDate(today);
      return db.select().from(items).where(and(active,
        or(isNull(items.seriesId),lte(items.scheduledDate,today)),
        filters.text?sql`(position(lower(${filters.text}) in lower(${items.title}))>0 OR position(lower(${filters.text}) in lower(coalesce(${items.notes},'')))>0)`:undefined,
        filters.categoryId===undefined?undefined:filters.categoryId===null?isNull(items.categoryId):eq(items.categoryId,filters.categoryId),
        filters.priority?eq(items.priority,filters.priority):undefined,
        filters.state==="pending"?and(eq(items.hasCheckbox,true),isNull(items.completedAt)):filters.state==="done"?and(eq(items.hasCheckbox,true),isNotNull(items.completedAt)):filters.state==="no-checkbox"?eq(items.hasCheckbox,false):undefined,
        filters.from?gte(items.scheduledDate,filters.from):undefined,filters.to?lte(items.scheduledDate,filters.to):undefined,
        filters.planning==="dated"?isNotNull(items.scheduledDate):filters.planning?eq(items.flexibleList,filters.planning):undefined
      )).orderBy(asc(sql`${items.completedAt} IS NOT NULL`),asc(items.scheduledDate),asc(items.flexibleList),asc(items.manualOrder),desc(items.createdAt),asc(items.id));
    },
    async createItem(input: CreateItem) {
      const [settings] = await db.select({ defaultPriority: preferences.defaultPriority, defaultList: preferences.defaultList })
        .from(preferences).where(eq(preferences.ownerId, owner.id));
      const [row] = await db.insert(items).values({
        ownerId: owner.id, title: input.title.trim(), notes: input.notes,
        manualOrder: newRank(input.scheduledDate ? {date:input.scheduledDate} : {list:input.flexibleList ?? settings?.defaultList ?? "week"}),
        hasCheckbox: input.hasCheckbox, isEvent: input.isEvent, priority: input.priority ?? settings?.defaultPriority ?? "medium",
        categoryId: input.categoryId, scheduledTime: input.scheduledTime, reminders:input.reminders??[],notificationNotBefore:new Date(),
        scheduledDate: input.scheduledDate ?? null,
        flexibleList: input.scheduledDate ? null : input.flexibleList ?? settings?.defaultList ?? "week",
      }).returning();
      return row;
    },
    async createRecurringItem(input:CreateItem, rule:RecurrenceRule) {
      if(!input.scheduledDate) throw new Error("Fecha de inicio obligatoria.");
      const [series]=await db.insert(recurrenceSeries).values({ownerId:owner.id,title:input.title.trim(),notes:input.notes,hasCheckbox:input.hasCheckbox,isEvent:input.isEvent,categoryId:input.categoryId,priority:input.priority,scheduledTime:input.scheduledTime,reminders:input.reminders??[],notificationNotBefore:new Date(),startDate:input.scheduledDate,rule}).returning();
      return series;
    },
    async getSeries(id:string,date?:string){
      const [series]=await db.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,id)));
      return series && date ? {...series,...effectiveVersion(series,date)} : series;
    },
    async getItem(id: string) {
      const [row] = await db.select().from(items).where(ownedItem(id));
      return row;
    },
    async getActiveItem(id: string) {
      const [row] = await db.select().from(items).where(and(active,eq(items.id,id)));
      return row;
    },
    async listActiveItems(planning?: { date: string } | { list: "week" | "month" | "someday" }) {
      if(planning && "date" in planning) await materializeDate(planning.date);
      const filter = planning ? ("date" in planning ? eq(items.scheduledDate, planning.date) : eq(items.flexibleList, planning.list)) : or(isNull(items.seriesId),lte(items.scheduledDate,await ownerToday()));
      return db.select().from(items).where(and(active, filter))
        .orderBy(asc(sql`${items.completedAt} IS NOT NULL`), asc(items.manualOrder), desc(items.createdAt), asc(items.id));
    },
    async listDateRange(from:string,to:string){
      await materializeRange(from,to);
      return db.select().from(items).where(and(active,gte(items.scheduledDate,from),lte(items.scheduledDate,to))).orderBy(asc(items.scheduledDate),asc(sql`${items.completedAt} IS NOT NULL`),asc(items.manualOrder),desc(items.createdAt),asc(items.id));
    },
    async updateItem(id: string, input: CreateItem, completion?: Date, scope: SeriesScope = "single", rule?: RecurrenceRule) {
      const current=await db.select().from(items).where(and(active,eq(items.id,id))).then(rows=>rows[0]);
      if(!current) return undefined;
      if(current.seriesId && scope!=="single"){
        if(!current.occurrenceDate||input.scheduledDate!==current.scheduledDate)return undefined;
        return db.transaction(async tx=>{
          const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,current.seriesId!))).for("update");
          if(!series)return undefined;
          const fields:TemplateFields={title:input.title.trim(),notes:input.notes??null,hasCheckbox:input.hasCheckbox??true,isEvent:input.isEvent??false,priority:input.priority??"medium",categoryId:input.categoryId??null,scheduledTime:input.scheduledTime??null,reminders:input.reminders??[]};
          const versions=revisedVersions(series,current.occurrenceDate!,scope,fields,rule);
          const changed={...series,versions};
          // A selected appearance must still be present if changing its pattern.
          if(rule&&!occursOn(changed,current.occurrenceDate!))return undefined;
          await tx.update(recurrenceSeries).set({versions,notificationNotBefore:new Date(),updatedAt:new Date()}).where(eq(recurrenceSeries.id,series.id));
          const rows=await tx.select().from(items).where(and(eq(items.ownerId,owner.id),eq(items.seriesId,series.id),isNull(items.deletedAt),isNull(items.archivedAt),isNull(items.completedAt),scope==="future"?gte(items.occurrenceDate,current.occurrenceDate!):undefined)).for("update");
          for(const row of rows){
            if(row.recurrenceException&&row.id!==id)continue;
            const date=row.occurrenceDate!;
            const matches=occursOn(changed,date);
            await tx.update(items).set({...fieldsOf(effectiveVersion(changed,date)),recurrenceSuppressed:!matches,recurrenceException:false,notificationNotBefore:new Date(),updatedAt:new Date()}).where(and(eq(items.ownerId,owner.id),eq(items.id,row.id)));
          }
          const [result]=await tx.select().from(items).where(ownedItem(id));
          return result;
        });
      }
      if(current.seriesId && (!input.scheduledDate||(current.completedAt&&input.scheduledDate>await ownerToday())))return undefined;
      const [row] = await db.update(items).set({
        title: input.title.trim(), notes: input.notes ?? null, hasCheckbox: input.hasCheckbox ?? true,
        recurrenceException: !!current.seriesId,
        isEvent: input.isEvent ?? false, priority: input.priority ?? "medium", categoryId: input.categoryId ?? null,
        scheduledTime: input.scheduledTime ?? null, reminders:input.reminders??[],notificationNotBefore:new Date(), scheduledDate: input.scheduledDate ?? null,
        flexibleList: input.scheduledDate ? null : input.flexibleList ?? "week",
        completedAt: input.hasCheckbox === false ? null : completion ? sql`CASE WHEN ${items.completedAt} IS NOT NULL THEN ${completion.toISOString()}::timestamptz ELSE NULL END` : sql`${items.completedAt}`,
        updatedAt: new Date(),
      }).where(and(active,eq(items.id,id))).returning();
      return row;
    },
    async duplicateItem(id: string) {
      const [source] = await db.select().from(items).where(and(active,eq(items.id,id)));
      if (!source) return undefined;
      const { title, notes, hasCheckbox, isEvent, priority, categoryId, scheduledTime, scheduledDate, flexibleList,reminders } = source;
      const [row] = await db.insert(items).values({ ownerId: owner.id, title, notes, hasCheckbox, isEvent, priority, categoryId, scheduledTime, scheduledDate, flexibleList,reminders,notificationNotBefore:new Date(), manualOrder: newRank(scheduledDate ? {date:scheduledDate} : {list:flexibleList ?? "week"}) }).returning();
      return row;
    },
    async trashItem(id: string, scope: SeriesScope="single") {
      const current=await db.select().from(items).where(and(active,eq(items.id,id))).then(rows=>rows[0]);
      if(!current)return undefined;
      if(current.seriesId&&scope!=="single")return db.transaction(async tx=>{
        const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,current.seriesId!))).for("update");
        if(!series)return undefined;
        const now=new Date();const batch=randomUUID();const fromDate=scope==="all"?series.startDate:current.occurrenceDate!;
        await tx.update(recurrenceSeries).set({cancellations:[...series.cancellations,{id:batch,fromDate,deletedAt:now.toISOString()}],updatedAt:now}).where(eq(recurrenceSeries.id,series.id));
        await tx.update(items).set({deletedAt:now,seriesDeletionId:batch,updatedAt:now}).where(and(eq(items.ownerId,owner.id),eq(items.seriesId,series.id),gte(items.occurrenceDate,fromDate),isNull(items.deletedAt)));
        return current;
      });
      const [row] = await db.update(items).set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(and(ownedItem(id), isNull(items.deletedAt), isNull(items.archivedAt))).returning();
      return row;
    },
    async archiveItem(id:string,wholeSeries=false){
      const today=await ownerToday(),now=new Date();
      return db.transaction(async tx=>{
        const [current]=await tx.select().from(items).where(and(active,eq(items.id,id)));
        if(!current)return false;
        if(wholeSeries&&current.seriesId){
          const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,current.seriesId))).for("update");
          if(!series||series.archivedAt)return false;
          await tx.update(recurrenceSeries).set({archivedAt:now,archivedFrom:today,updatedAt:now}).where(eq(recurrenceSeries.id,series.id));
          await tx.update(items).set({archivedAt:now,archiveBatchId:series.id,updatedAt:now}).where(and(eq(items.ownerId,owner.id),eq(items.seriesId,series.id),isNull(items.archivedAt),isNull(items.deletedAt),eq(items.recurrenceSuppressed,false)));
          return true;
        }
        await tx.update(items).set({archivedAt:now,updatedAt:now}).where(and(active,eq(items.id,id)));
        return true;
      });
    },
    async listArchived(){
      const series=await db.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),isNotNull(recurrenceSeries.archivedAt))).orderBy(desc(recurrenceSeries.archivedAt));
      const rows=await db.select().from(items).where(and(eq(items.ownerId,owner.id),isNotNull(items.archivedAt),isNull(items.deletedAt))).orderBy(desc(items.archivedAt),desc(items.scheduledDate));
      return {series,rows};
    },
    async restoreArchivedItem(id:string){
      return db.transaction(async tx=>{
        const [row]=await tx.select().from(items).where(and(ownedItem(id),isNotNull(items.archivedAt),isNull(items.deletedAt)));
        if(!row||row.archiveBatchId)return false;
        if(row.seriesId){
          const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,row.seriesId))).for("update");
          if(series?.archivedAt||series?.cancellations.some(c=>c.fromDate<=row.occurrenceDate!))return false;
        }
        const now=new Date();
        await tx.update(items).set({archivedAt:null,notificationNotBefore:now,updatedAt:now}).where(ownedItem(id));return true;
      });
    },
    async restoreArchivedSeries(id:string){
      const today=await ownerToday(),now=new Date();
      return db.transaction(async tx=>{
        const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,id),isNotNull(recurrenceSeries.archivedAt))).for("update");
        if(!series)return false;
        const pausedRanges=series.archivedFrom&&series.archivedFrom<today?[...series.pausedRanges,{from:series.archivedFrom,until:today}]:series.pausedRanges;
        await tx.update(recurrenceSeries).set({archivedAt:null,archivedFrom:null,pausedRanges,notificationNotBefore:now,updatedAt:now}).where(eq(recurrenceSeries.id,id));
        const rows=await tx.select().from(items).where(and(eq(items.ownerId,owner.id),eq(items.archiveBatchId,id))).for("update");
        for(const row of rows){
          const missed=!row.completedAt&&pausedRanges.some(p=>p.from<=row.occurrenceDate!&&row.occurrenceDate!<p.until);
          await tx.update(items).set({archiveBatchId:null,archivedAt:null,recurrenceSuppressed:missed,notificationNotBefore:now,updatedAt:now}).where(ownedItem(row.id));
        }
        return true;
      });
    },
    async listTrashed(){
      return db.select().from(items).where(and(eq(items.ownerId,owner.id),isNotNull(items.deletedAt))).orderBy(desc(items.deletedAt),asc(items.scheduledDate),asc(items.id));
    },
    // Only user-confirmed commands from the trash UI call this method.
    async purgeTrash(id?:string){
      return db.transaction(async tx=>{
        await tx.select({id:users.id}).from(users).where(eq(users.id,owner.id)).for("update");
        const deleted=and(eq(items.ownerId,owner.id),isNotNull(items.deletedAt));
        let rows:typeof items.$inferSelect[];
        if(id){
          const [selected]=await tx.select().from(items).where(and(deleted,eq(items.id,id)));
          if(!selected)return false;
          rows=selected.seriesDeletionId?await tx.select().from(items).where(and(deleted,eq(items.seriesDeletionId,selected.seriesDeletionId))):[selected];
        }else rows=await tx.select().from(items).where(deleted);
        const seriesIds=[...new Set(rows.flatMap(row=>row.seriesId?[row.seriesId]:[]))].sort();
        for(const seriesId of seriesIds){
          const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,seriesId))).for("update");
          if(!series)continue;
          const candidates=rows.filter(row=>row.seriesId===seriesId);
          const related=await tx.select().from(items).where(and(deleted,inArray(items.id,candidates.map(row=>row.id)))).for("update");
          if(!related.length)continue;
          const batches=new Set(related.flatMap(row=>row.seriesDeletionId?[row.seriesDeletionId]:[]));
          const excludedDates=[...new Set([...series.excludedDates,...related.flatMap(row=>!row.seriesDeletionId&&row.occurrenceDate?[row.occurrenceDate]:[])])];
          const cancellations=series.cancellations.map(c=>batches.has(c.id)?{...c,permanent:true}:c);
          await tx.update(recurrenceSeries).set({excludedDates,cancellations,updatedAt:new Date()}).where(eq(recurrenceSeries.id,seriesId));
        }
        // Lock/check the trashed predicate again: never delete active or foreign rows.
        const ids=rows.map(row=>row.id);
        if(ids.length)await tx.delete(items).where(and(deleted,inArray(items.id,ids)));
        for(const seriesId of seriesIds){
          const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,seriesId)));
          if(!series?.cancellations.some(c=>c.permanent&&c.fromDate===series.startDate))continue;
          const [remaining]=await tx.select({id:items.id}).from(items).where(and(eq(items.ownerId,owner.id),eq(items.seriesId,seriesId))).limit(1);
          if(!remaining)await tx.delete(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,seriesId)));
        }
        return true;
      });
    },
    // Restore a single deletion or the entire recoverable series deletion batch.
    async restoreTrashedItem(id:string){
      return db.transaction(async tx=>{
        const [current]=await tx.select().from(items).where(ownedItem(id));
        if(!current?.deletedAt)return false;
        if(!current.seriesId){
          await tx.update(items).set({deletedAt:null,notificationNotBefore:new Date(),updatedAt:new Date()}).where(ownedItem(id));return true;
        }
        const [series]=await tx.select().from(recurrenceSeries).where(and(eq(recurrenceSeries.ownerId,owner.id),eq(recurrenceSeries.id,current.seriesId))).for("update");
        if(!series)return false;
        const batch=current.seriesDeletionId;
        if(series.excludedDates.includes(current.occurrenceDate!)||series.cancellations.some(c=>c.permanent&&(c.id===batch||c.fromDate<=current.occurrenceDate!)))return false;
        const [stillDeleted]=await tx.select({id:items.id}).from(items).where(and(ownedItem(id),isNotNull(items.deletedAt))).for("update");if(!stillDeleted)return false;
        const cancellations=series.cancellations.filter(c=>c.id!==batch);
        if(batch)await tx.update(recurrenceSeries).set({cancellations,notificationNotBefore:new Date(),updatedAt:new Date()}).where(eq(recurrenceSeries.id,series.id));
        const candidates=batch?await tx.select().from(items).where(and(eq(items.ownerId,owner.id),eq(items.seriesId,series.id),eq(items.seriesDeletionId,batch))).for("update"):[current];
        for(const row of candidates){
          const covering=cancellations.find(c=>c.fromDate<=row.occurrenceDate!);
          await tx.update(items).set({deletedAt:covering?new Date(covering.deletedAt):null,seriesDeletionId:covering?.id??null,notificationNotBefore:new Date(),...(series.archivedAt?{archivedAt:row.archivedAt??series.archivedAt,archiveBatchId:row.archiveBatchId??series.id}:{}),updatedAt:new Date()}).where(ownedItem(row.id));
        }
        return true;
      });
    },
    async setListSortMode(plan: Planning, mode: "manual" | "priority") {
      await db.update(preferences).set({ listSortModes: sql`jsonb_set(${preferences.listSortModes}, ARRAY[${planningKey(plan)}]::text[], to_jsonb(${mode}::text), true)` })
        .where(eq(preferences.ownerId, owner.id));
    },
    async moveItem(id: string, plan: Planning, targetId?: string, after = false) {
      return db.transaction(async tx => {
        await tx.select({id:users.id}).from(users).where(eq(users.id,owner.id)).for("update");
        const [source] = await tx.select().from(items).where(and(active,eq(items.id,id)));
        if (!source || (source.reminders.length>0 && !("date" in plan)) || (source.seriesId && (!("date" in plan) || plan.date!==source.scheduledDate))) return false;
        const completed = source.completedAt !== null;
        const candidates = await tx.select({id:items.id}).from(items).where(and(active,byPlan(plan),completionGroup(completed)))
          .orderBy(asc(items.manualOrder),desc(items.createdAt),asc(items.id));
        const ids = candidates.map(row => row.id).filter(candidate => candidate !== id);
        if (targetId === id) return true;
        if (targetId && !ids.includes(targetId)) return false;
        const index = targetId ? ids.indexOf(targetId)+(after ? 1:0) : 0;
        ids.splice(index,0,id);
        // Relative order of hidden candidates is preserved; only the source changes position.
        for (let i=0;i<ids.length;i++) {
          await tx.update(items).set(ids[i]===id ? {
            scheduledDate: "date" in plan ? plan.date : null, flexibleList: "list" in plan ? plan.list : null, manualOrder:i, ...(source.scheduledDate!==("date" in plan?plan.date:null)?{notificationNotBefore:new Date()}:{}),updatedAt:new Date(),
          } : {manualOrder:i}).where(and(active,eq(items.id,ids[i])));
        }
        return true;
      });
    },
    async setItemCompleted(id: string, completed: boolean) {
      const now = new Date();
      const today = await ownerToday();
      const [row] = await db.update(items)
        .set({ completedAt: completed ? sql`coalesce(${items.completedAt}, ${now.toISOString()}::timestamptz)` : null, updatedAt: now })
        .where(and(active,eq(items.id,id), eq(items.hasCheckbox, true), completed ? or(isNull(items.seriesId),lte(items.scheduledDate,today)) : undefined)).returning();
      return row;
    },
    async setCompletedAt(id: string, completedAt: Date | null) {
      const today=await ownerToday();
      const [row] = await db.update(items).set({ completedAt, updatedAt: new Date() })
        .where(and(active,eq(items.id,id), eq(items.hasCheckbox, true),completedAt ? or(isNull(items.seriesId),lte(items.scheduledDate,today)) : undefined)).returning();
      return row;
    },
  };
}
