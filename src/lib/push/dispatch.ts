import { ownerRepository } from "../../db/repository";
import { pushRepository,isDue,type PushDatabase } from "../../db/push-repository";
import { localDate,validTimezone } from "../tasks/input";
import { shiftDate } from "../tasks/dates";
import { reminderDueAt } from "../reminders/due";
import type { PushKeys } from "./subscription";

type Payload={title:string;body:string;taskId:string;deliveryId:string;sound:boolean;snoozeMinutes:number};
export type PushSender=(keys:PushKeys,payload:Payload)=>Promise<void>;

// The schedule provider calls this worker. A delivery is claimed before sending;
// an ambiguous failure is not retried, to prioritize at-most-once delivery.
export async function dispatchDueReminders(db:PushDatabase,now:Date,send:PushSender){
 const repo=pushRepository(db);
 const devices=await repo.activeDevices();
 const owners=new Map<string,typeof devices>();
 for(const device of devices){const group=owners.get(device.ownerId)??[];group.push(device);owners.set(device.ownerId,group);}
 const result={sent:0,failed:0,claims:0};
 for(const [ownerId,group] of owners){
  const timezone=validTimezone(group[0].timezone),today=localDate(timezone,now);
  const items=await ownerRepository(db,{id:ownerId}).listDateRange(shiftDate(today,-1),shiftDate(today,7));
  for(const task of items){
   if(!task.scheduledDate||task.completedAt||!task.reminders.length)continue;
   for(const reminder of task.reminders){
    const due=reminderDueAt(reminder,task.scheduledDate,task.scheduledTime,timezone);
    if(!due||!isDue(due,now,task.notificationNotBefore))continue;
    for(const {subscription} of group){
     const claimed=await repo.claim(ownerId,subscription.id,task.id,reminder.id,due,now);
     if(!claimed)continue;result.claims++;
     let status:"sent"|"failed"="failed";
     try{
      await send(claimed.device,{title:claimed.task.title,body:claimed.reminder.message??(claimed.task.hasCheckbox?"¿Ya hiciste esta tarea?":"Tenés un evento programado."),taskId:claimed.task.id,deliveryId:claimed.delivery.id,sound:claimed.sound,snoozeMinutes:claimed.snoozeMinutes});
      status="sent";result.sent++;
     }catch(error){
      result.failed++;
      const code=typeof error==="object"&&error!==null&&"statusCode" in error?error.statusCode:null;
      if(code===404||code===410)await repo.revokeSubscription(ownerId,claimed.device.id);
     }
     await repo.finish(ownerId,claimed.delivery.id,status);
    }
   }
  }
 }
 return result;
}
