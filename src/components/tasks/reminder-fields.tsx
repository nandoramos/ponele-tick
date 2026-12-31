"use client";

import { useState } from "react";
import { Bell,Plus,Trash2 } from "lucide-react";
import { durationLabel,relativePresets,type ReminderConfig } from "@/lib/reminders/config";

export function ReminderFields({reminders,onChange,hasDate,scheduledTime,defaultSnooze,fieldClass}:{reminders:ReminderConfig[];onChange:(values:ReminderConfig[])=>void;hasDate:boolean;scheduledTime:string;defaultSnooze:number;fieldClass:string}){
 const [customIntervals,setCustomIntervals]=useState<Record<string,boolean>>({});
 function change(id:string,value:ReminderConfig){onChange(reminders.map(r=>r.id===id?value:r));}
 function add(){
  const common={id:crypto.randomUUID(),message:null,snoozeMinutes:null};
  onChange([...reminders,scheduledTime?{...common,kind:"relative",minutesBefore:0}:{...common,kind:"clock",time:""}]);
 }
 return <section className="space-y-3 rounded-lg border border-border p-3">
   <input type="hidden" name="reminders" value={JSON.stringify(reminders)}/>
   <div className="flex flex-wrap items-center justify-between gap-2">
     <h3 className="flex items-center gap-2 text-sm font-medium"><Bell size={16}/> Recordatorios</h3>
     <button type="button" disabled={!hasDate||reminders.length>=20} onClick={add} className="flex items-center gap-1 rounded px-2 py-1 text-sm text-primary disabled:opacity-40"><Plus size={16}/> Agregar</button>
   </div>
   {!hasDate&&<p className="text-xs text-muted-foreground">Asigná una fecha concreta para programar avisos.{reminders.length>0?" O quitá los recordatorios existentes.":""}</p>}
   {reminders.map(reminder=>{
     const preset=reminder.kind==="relative"&&!(customIntervals[reminder.id]??!relativePresets.some(n=>n===reminder.minutesBefore))?String(reminder.minutesBefore):"custom";
     return <div key={reminder.id} className="space-y-3 rounded-lg border border-border bg-background/30 p-3">
       <div className="flex items-center gap-2">
         <select aria-label="Tipo de aviso" className={fieldClass} value={reminder.kind} onChange={e=>{
           const shared={id:reminder.id,message:reminder.message,snoozeMinutes:reminder.snoozeMinutes};
           setCustomIntervals(current=>({...current,[reminder.id]:false}));
           change(reminder.id,e.target.value==="clock"?{...shared,kind:"clock",time:""}:{...shared,kind:"relative",minutesBefore:0});
         }}><option value="clock">A una hora</option><option value="relative">Respecto a la hora de la tarea</option></select>
         <button type="button" aria-label="Quitar recordatorio" onClick={()=>onChange(reminders.filter(r=>r.id!==reminder.id))} className="grid size-10 shrink-0 place-items-center rounded text-destructive hover:bg-secondary"><Trash2 size={17}/></button>
       </div>
       {reminder.kind==="clock"?<label className="block space-y-1 text-sm">Hora del aviso<input type="time" required className={fieldClass} value={reminder.time} onChange={e=>change(reminder.id,{...reminder,time:e.target.value})}/></label>:<>
         {!scheduledTime&&<p className="text-xs text-destructive">Este aviso necesita una hora en la tarea o evento.</p>}
         <label className="block space-y-1 text-sm">Cuándo<select className={fieldClass} value={preset} onChange={e=>{setCustomIntervals(current=>({...current,[reminder.id]:e.target.value==="custom"}));change(reminder.id,{...reminder,minutesBefore:e.target.value==="custom"?45:Number(e.target.value)});}}>{relativePresets.map(n=><option key={n} value={n}>{n===0?"A la hora":durationLabel(n)+" antes"}</option>)}<option value="custom">Intervalo personalizado</option></select></label>
         {preset==="custom"&&<label className="block space-y-1 text-sm">Minutos antes<input type="number" required min="1" max="10080" value={reminder.minutesBefore||""} onChange={e=>change(reminder.id,{...reminder,minutesBefore:Number(e.target.value)})} className={fieldClass}/></label>}
       </>}
       <label className="block space-y-1 text-sm">Mensaje personalizado (opcional)<input className={fieldClass} maxLength={250} placeholder="Metele que se te va el día" value={reminder.message??""} onChange={e=>change(reminder.id,{...reminder,message:e.target.value||null})}/></label>
       <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={reminder.snoozeMinutes===null} onChange={e=>change(reminder.id,{...reminder,snoozeMinutes:e.target.checked?null:defaultSnooze})}/> Posposición general ({durationLabel(defaultSnooze)})</label>
       {reminder.snoozeMinutes!==null&&<label className="block space-y-1 text-sm">Posposición (minutos)<input type="number" required min="1" max="10080" className={fieldClass} value={reminder.snoozeMinutes||""} onChange={e=>change(reminder.id,{...reminder,snoozeMinutes:Number(e.target.value)})}/></label>}
     </div>;
   })}
 </section>;
}
