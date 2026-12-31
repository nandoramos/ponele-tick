"use client";

import { useState } from "react";
import { defaultRule, weekdayNames, recurrenceSummary, type Frequency, type RecurrenceRule } from "@/lib/recurrence/rules";

const units = {daily:"días",weekly:"semanas",monthly:"meses",yearly:"años"};

export function RecurrenceFields({date,fieldClass,initial}:{date:string;fieldClass:string;initial?:RecurrenceRule}) {
  const [frequency,setFrequency]=useState<Frequency|"none">(initial?.frequency??"none");
  const [rule,setRule]=useState<RecurrenceRule>(()=>initial??defaultRule(date));
  const update=(patch:Partial<RecurrenceRule>)=>setRule(current=>({...current,...patch}));
  return <div className="space-y-3 rounded-lg border border-border p-3">
    <label className="block space-y-1 text-sm">Repetición
      <select name="recurrence" className={fieldClass} value={frequency} onChange={e=>{const value=e.target.value as Frequency|"none";setFrequency(value);if(value!=="none") update({frequency:value});}}>
        {!initial&&<option value="none">No se repite</option>}<option value="daily">Diaria</option><option value="weekly">Semanal</option><option value="monthly">Mensual</option><option value="yearly">Anual</option>
      </select>
    </label>
    {frequency!=="none"&&<>
      <label className="flex items-center gap-2 text-sm">Cada <input className={fieldClass+" max-w-24"} type="number" name="interval" min="1" max="999" required value={rule.interval||""} onChange={e=>update({interval:Number(e.target.value)})}/> {units[frequency]}</label>
      {frequency==="weekly"&&<fieldset><legend className="mb-2 text-sm">Días de la semana</legend><div className="flex flex-wrap gap-2">{weekdayNames.map((day,i)=><label key={day} className="flex items-center gap-1 rounded border border-border px-2 py-2 text-xs capitalize"><input type="checkbox" name="weekdays" value={i} checked={rule.weekdays.includes(i)} onChange={e=>update({weekdays:e.target.checked?[...rule.weekdays,i].sort((a,b)=>a-b):rule.weekdays.filter(d=>d!==i)})}/>{day.slice(0,3)}</label>)}</div></fieldset>}
      {frequency==="monthly"&&<div className="space-y-2">
        <label className="block text-sm">Repetir por<select name="monthMode" className={fieldClass} value={rule.monthMode} onChange={e=>update({monthMode:e.target.value as RecurrenceRule["monthMode"]})}><option value="day">Día del mes</option><option value="ordinal">Día de la semana en el mes</option></select></label>
        {rule.monthMode==="day"?<label className="block text-sm">Día <input type="number" className={fieldClass} name="monthDay" min="1" max="31" required value={rule.monthDay||""} onChange={e=>update({monthDay:Number(e.target.value)})}/></label>:<div className="grid grid-cols-2 gap-2">
          <select aria-label="Posición en el mes" name="ordinal" className={fieldClass} value={rule.ordinal} onChange={e=>update({ordinal:Number(e.target.value)})}>{["Primer","Segundo","Tercer","Cuarto","Quinto","Último"].map((name,i)=><option key={name} value={i===5?-1:i+1}>{name}</option>)}</select>
          <select aria-label="Día de la semana" name="ordinalWeekday" className={fieldClass} value={rule.ordinalWeekday} onChange={e=>update({ordinalWeekday:Number(e.target.value)})}>{weekdayNames.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></div>}
      </div>}
      <label className="block text-sm">Termina<select name="recurrenceEnd" className={fieldClass} value={rule.end.type} onChange={e=>update({end:e.target.value==="date"?{type:"date",date}:e.target.value==="count"?{type:"count",count:10}:{type:"never"}})}><option value="never">Nunca</option><option value="date">En una fecha</option><option value="count">Después de cierta cantidad</option></select></label>
      {rule.end.type==="date"&&<input aria-label="Fecha final" name="endDate" type="date" min={date} required className={fieldClass} value={rule.end.date} onChange={e=>update({end:{type:"date",date:e.target.value}})}/>}
      {rule.end.type==="count"&&<label className="block text-sm">Cantidad de apariciones<input name="endCount" type="number" min="1" max="10000" required className={fieldClass} value={rule.end.count||""} onChange={e=>update({end:{type:"count",count:Number(e.target.value)}})}/></label>}
      <p className="text-xs text-muted-foreground">{recurrenceSummary(rule)}. Cada aparición tiene su propio tick.</p>
    </>}
  </div>;
}
