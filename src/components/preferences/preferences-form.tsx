"use client";

import { useActionState,useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { savePreferencesAction,type PreferenceActionState } from "@/lib/preferences/actions";
import { snoozeOptions,type PreferenceValues } from "@/lib/preferences/input";
import { planningLabels } from "@/lib/tasks/input";

const fieldClass="min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:border-primary sm:text-sm";
const snoozeLabels:Record<number,string>={10:"10 minutos",30:"30 minutos",60:"1 hora",120:"2 horas",1440:"1 día"};
export function PreferencesForm({values}:{values:PreferenceValues}){
 const [state,action,pending]=useActionState(async(previous:PreferenceActionState,form:FormData)=>{try{return await savePreferencesAction(previous,form);}catch{return {error:"No pudimos confirmar el guardado. Revisá la conexión."};}},{} as PreferenceActionState);
 const [draft,setDraft]=useState(values);
 const [snooze,setSnooze]=useState(snoozeOptions.some(value=>value===values.snoozeMinutes)?String(values.snoozeMinutes):"custom");
 const [custom,setCustom]=useState(values.snoozeMinutes);
 const patch=(value:Partial<PreferenceValues>)=>setDraft(current=>({...current,...value}));
 return <form action={action} className="space-y-4">
   <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
     <h2 className="font-semibold">Tareas</h2>
     <div className="grid gap-4 sm:grid-cols-2">
       <label className="block space-y-1 text-sm">Planificación inicial<select name="defaultList" className={fieldClass} value={draft.defaultList} onChange={e=>patch({defaultList:e.target.value as PreferenceValues["defaultList"]})}>{Object.entries(planningLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
       <label className="block space-y-1 text-sm">Prioridad inicial<select name="defaultPriority" className={fieldClass} value={draft.defaultPriority} onChange={e=>patch({defaultPriority:e.target.value as PreferenceValues["defaultPriority"]})}><option value="low">Baja</option><option value="medium">Media</option><option value="high">Alta</option></select></label>
       <label className="block space-y-1 text-sm">Orden de listas predeterminado<select name="sortMode" className={fieldClass} value={draft.sortMode} onChange={e=>patch({sortMode:e.target.value as PreferenceValues["sortMode"]})}><option value="manual">Manual</option><option value="priority">Por prioridad</option></select></label>
     </div>
   </section>
   <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
     <h2 className="font-semibold">Calendario</h2>
     <label className="block space-y-1 text-sm">Primer día de la semana<select name="weekStart" className={fieldClass} value={draft.weekStart} onChange={e=>patch({weekStart:e.target.value as PreferenceValues["weekStart"]})}><option value="monday">Lunes</option><option value="sunday">Domingo</option></select></label>
   </section>
   <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
     <div><h2 className="font-semibold">Recordatorios</h2><p className="mt-1 text-xs text-muted-foreground">Configurá cómo se envían los avisos a tus dispositivos vinculados.</p></div>
     <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="pushEnabled" checked={draft.pushEnabled} onChange={e=>patch({pushEnabled:e.target.checked})} className="size-5 accent-primary"/> Permitir avisos en dispositivos vinculados</label>
     <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="notificationSound" checked={draft.notificationSound} onChange={e=>patch({notificationSound:e.target.checked})} className="size-5 accent-primary"/> Sonido (si el dispositivo lo permite)</label>
     <label className="block space-y-1 text-sm">Posposición predeterminada<select name="snooze" className={fieldClass} value={snooze} onChange={e=>setSnooze(e.target.value)}>{snoozeOptions.map(value=><option key={value} value={value}>{snoozeLabels[value]}</option>)}<option value="custom">Personalizada</option></select></label>
     {snooze==="custom"&&<label className="block space-y-1 text-sm">Minutos<input type="number" min="1" max="10080" required name="customSnooze" className={fieldClass} value={custom||""} onChange={e=>setCustom(Number(e.target.value))}/></label>}
   </section>
   <div className="flex flex-wrap items-center gap-3">
     <Button type="submit" disabled={pending}><Save size={16}/>{pending?"Guardando…":"Guardar cambios"}</Button>
     {state.saved&&<p role="status" className="text-sm text-emerald-400">Configuración guardada.</p>}
     {state.error&&<p role="alert" className="text-sm text-destructive">{state.error}</p>}
   </div>
 </form>;
}
