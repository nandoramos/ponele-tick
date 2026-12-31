import { and,eq,isNull,or } from "drizzle-orm";
import type { PgDatabase,PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { items,preferences,pushSubscriptions,reminderDeliveries,users } from "./schema";
import type { PushKeys } from "../lib/push/subscription";
import { reminderDueAt } from "../lib/reminders/due";
import { validTimezone } from "../lib/tasks/input";

export type PushDatabase=Pick<PgDatabase<PgQueryResultHKT,typeof schema>,"select"|"insert"|"update"|"delete"|"transaction">;
export const graceMinutes=20;
export function isDue(due:Date,now:Date,notBefore?:Date|null){
 return due<=now&&due.getTime()>=now.getTime()-graceMinutes*60_000&&(!notBefore||due>=notBefore);
}

export function pushRepository(db:PushDatabase){
 return {
  async register(ownerId:string,deviceId:string,keys:PushKeys){
   return db.transaction(async tx=>{
    await tx.select({id:users.id}).from(users).where(eq(users.id,ownerId)).for("update");
    const matching=await tx.select().from(pushSubscriptions).where(and(isNull(pushSubscriptions.revokedAt),or(eq(pushSubscriptions.deviceId,deviceId),eq(pushSubscriptions.endpoint,keys.endpoint)))).for("update");
    const existing=matching.find(row=>row.ownerId===ownerId&&row.deviceId===deviceId&&row.endpoint===keys.endpoint);
    for(const row of matching)if(row.id!==existing?.id)await tx.update(pushSubscriptions).set({revokedAt:new Date(),updatedAt:new Date()}).where(eq(pushSubscriptions.id,row.id));
    const [result]=existing?await tx.update(pushSubscriptions).set({...keys,updatedAt:new Date()}).where(eq(pushSubscriptions.id,existing.id)).returning():await tx.insert(pushSubscriptions).values({ownerId,deviceId,...keys}).returning();
    await tx.update(preferences).set({pushEnabled:true,updatedAt:new Date()}).where(eq(preferences.ownerId,ownerId));
    return result;
   });
  },
  async revoke(ownerId:string,deviceId:string){
   await db.update(pushSubscriptions).set({revokedAt:new Date(),updatedAt:new Date()}).where(and(eq(pushSubscriptions.ownerId,ownerId),eq(pushSubscriptions.deviceId,deviceId),isNull(pushSubscriptions.revokedAt)));
  },
  async revokeSubscription(ownerId:string,id:string){
   await db.update(pushSubscriptions).set({revokedAt:new Date(),updatedAt:new Date()}).where(and(eq(pushSubscriptions.ownerId,ownerId),eq(pushSubscriptions.id,id),isNull(pushSubscriptions.revokedAt)));
  },
  async authorizedDelivery(ownerId:string,deviceId:string,id:string){
   const [row]=await db.select({delivery:reminderDeliveries,task:items,settings:preferences}).from(reminderDeliveries)
    .innerJoin(pushSubscriptions,and(eq(pushSubscriptions.id,reminderDeliveries.subscriptionId),eq(pushSubscriptions.ownerId,reminderDeliveries.ownerId)))
    .innerJoin(items,and(eq(items.id,reminderDeliveries.itemId),eq(items.ownerId,reminderDeliveries.ownerId)))
    .innerJoin(preferences,eq(preferences.ownerId,reminderDeliveries.ownerId))
    .where(and(eq(reminderDeliveries.id,id),eq(reminderDeliveries.ownerId,ownerId),eq(pushSubscriptions.deviceId,deviceId),isNull(pushSubscriptions.revokedAt),eq(preferences.pushEnabled,true),isNull(items.archivedAt),isNull(items.deletedAt),isNull(items.completedAt),eq(items.recurrenceSuppressed,false)));
   if(!row||row.delivery.status==="failed"||!row.task.scheduledDate)return;
   const reminder=row.task.reminders.find(r=>r.id===row.delivery.reminderId);if(!reminder)return;
   const due=reminderDueAt(reminder,row.task.scheduledDate,row.task.scheduledTime,validTimezone(row.settings.timezone));
   if(!due||due.getTime()!==row.delivery.dueAt.getTime()||(row.task.notificationNotBefore&&due<row.task.notificationNotBefore))return;
   return {title:row.task.title,body:reminder.message??(row.task.hasCheckbox?"¿Ya hiciste esta tarea?":"Tenés un evento programado."),taskId:row.task.id,deliveryId:row.delivery.id,sound:row.settings.notificationSound,snoozeMinutes:reminder.snoozeMinutes??row.settings.snoozeMinutes};
  },
  async activeDevice(ownerId:string,deviceId:string){
   const [row]=await db.select({id:pushSubscriptions.id}).from(pushSubscriptions).where(and(eq(pushSubscriptions.ownerId,ownerId),eq(pushSubscriptions.deviceId,deviceId),isNull(pushSubscriptions.revokedAt)));
   return !!row;
  },
  async activeDevices(){
   return db.select({ownerId:pushSubscriptions.ownerId,subscription:pushSubscriptions,timezone:preferences.timezone,defaultSnooze:preferences.snoozeMinutes,sound:preferences.notificationSound}).from(pushSubscriptions).innerJoin(preferences,eq(preferences.ownerId,pushSubscriptions.ownerId)).where(and(isNull(pushSubscriptions.revokedAt),eq(preferences.pushEnabled,true)));
  },
  async claim(ownerId:string,subscriptionId:string,itemId:string,reminderId:string,dueAt:Date,now:Date){
   return db.transaction(async tx=>{
    const [device]=await tx.select().from(pushSubscriptions).where(and(eq(pushSubscriptions.ownerId,ownerId),eq(pushSubscriptions.id,subscriptionId),isNull(pushSubscriptions.revokedAt))).for("update");
    if(!device)return;
    const [settings]=await tx.select().from(preferences).where(and(eq(preferences.ownerId,ownerId),eq(preferences.pushEnabled,true)));
    if(!settings)return;
    const [task]=await tx.select().from(items).where(and(eq(items.ownerId,ownerId),eq(items.id,itemId),isNull(items.archivedAt),isNull(items.deletedAt),isNull(items.completedAt),eq(items.recurrenceSuppressed,false))).for("update");
    if(!task?.scheduledDate)return;
    const reminder=task.reminders.find(r=>r.id===reminderId);if(!reminder)return;
    const due=reminderDueAt(reminder,task.scheduledDate,task.scheduledTime,validTimezone(settings.timezone));
    if(!due||due.getTime()!==dueAt.getTime()||!isDue(due,now,task.notificationNotBefore))return;
    const [delivery]=await tx.insert(reminderDeliveries).values({ownerId,subscriptionId,deviceId:device.deviceId,itemId,reminderId,dueAt}).onConflictDoNothing({target:[reminderDeliveries.ownerId,reminderDeliveries.deviceId,reminderDeliveries.itemId,reminderDeliveries.reminderId,reminderDeliveries.dueAt]}).returning();
    if(!delivery)return;
    return {delivery,device,task,reminder,sound:settings.notificationSound,snoozeMinutes:reminder.snoozeMinutes??settings.snoozeMinutes};
   });
  },
  async finish(ownerId:string,deliveryId:string,status:"sent"|"failed"){
   await db.update(reminderDeliveries).set({status,updatedAt:new Date()}).where(and(eq(reminderDeliveries.ownerId,ownerId),eq(reminderDeliveries.id,deliveryId),eq(reminderDeliveries.status,"claimed")));
  }
 };
}
