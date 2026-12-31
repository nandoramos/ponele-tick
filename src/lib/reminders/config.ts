export type ReminderConfig={id:string;kind:"relative";minutesBefore:number;message:string|null;snoozeMinutes:number|null}|{id:string;kind:"clock";time:string;message:string|null;snoozeMinutes:number|null};
export const relativePresets=[0,5,15,30,60,1440] as const;
const timePattern=/^([01]\d|2[0-3]):[0-5]\d$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseReminders(raw:FormDataEntryValue|null,hasDate:boolean,scheduledTime:string|null):{ok:true;reminders:ReminderConfig[]}|{ok:false;error:string}{
 if(raw===null||raw==="")return {ok:true,reminders:[]};
 if(typeof raw!=="string"||raw.length>30000)return {ok:false,error:"Recordatorios inválidos."};
 let data:unknown;
 try{data=JSON.parse(raw);}catch{return {ok:false,error:"Recordatorios inválidos."};}
 if(!Array.isArray(data)||data.length>20)return {ok:false,error:"Podés configurar hasta 20 recordatorios por elemento."};
 if(data.length&&!hasDate)return {ok:false,error:"Asigná una fecha concreta para programar recordatorios."};
 const reminders:ReminderConfig[]=[];const ids=new Set<string>();
 for(const value of data){
  if(!value||typeof value!=="object"||typeof value.id!=="string"||!uuid.test(value.id)||ids.has(value.id))return {ok:false,error:"Recordatorio inválido."};
  const message=typeof value.message==="string"?value.message.trim():null;
  if(message&&message.length>250)return {ok:false,error:"El texto del aviso puede tener hasta 250 caracteres."};
  const snooze=value.snoozeMinutes??null;
  if(snooze!==null&&(!Number.isInteger(snooze)||snooze<1||snooze>10080))return {ok:false,error:"La posposición del aviso debe ser de 1 minuto a 7 días."};
  const common={id:value.id,message:message||null,snoozeMinutes:snooze};
  if(value.kind==="relative"){
   if(!scheduledTime||!timePattern.test(scheduledTime))return {ok:false,error:"Los avisos relativos necesitan una hora de la tarea o evento."};
   if(!Number.isInteger(value.minutesBefore)||value.minutesBefore<0||value.minutesBefore>10080)return {ok:false,error:"Ingresá un intervalo entre 0 minutos y 7 días."};
   reminders.push({...common,kind:"relative",minutesBefore:value.minutesBefore});
  }else if(value.kind==="clock"){
   if(typeof value.time!=="string"||!timePattern.test(value.time))return {ok:false,error:"Ingresá una hora válida para el aviso."};
   reminders.push({...common,kind:"clock",time:value.time});
  }else return {ok:false,error:"Tipo de recordatorio inválido."};
  ids.add(value.id);
 }
 return {ok:true,reminders};
}
export function durationLabel(minutes:number):string {
 if(minutes===0)return "A la hora";
 if(minutes%1440===0)return minutes===1440?"1 día":minutes/1440+" días";
 if(minutes%60===0)return minutes===60?"1 hora":minutes/60+" horas";
 return minutes+" min";
}
export function reminderLabel(reminder:ReminderConfig){
 return reminder.kind==="clock"?"A las "+reminder.time:reminder.minutesBefore===0?"A la hora programada":durationLabel(reminder.minutesBefore)+" antes";
}
