import { parseLocalDateTime } from "../tasks/input";
import type { ReminderConfig } from "./config";

export function reminderDueAt(reminder:ReminderConfig,date:string,scheduledTime:string|null,timezone:string):Date|null {
 const time=reminder.kind==="clock"?reminder.time:scheduledTime?.slice(0,5);
 if(!time)return null;
 const local=parseLocalDateTime(date+"T"+time,timezone);
 if(!local)return null;
 return reminder.kind==="clock"?local:new Date(local.getTime()-reminder.minutesBefore*60_000);
}
