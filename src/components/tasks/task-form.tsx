"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { ChevronDown, Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createTaskAction, updateTaskAction, type TaskActionState } from "@/lib/tasks/actions";
import { scopeLabels, type SeriesScope } from "@/lib/recurrence/series";
import type { RecurrenceRule } from "@/lib/recurrence/rules";
import type { ReminderConfig } from "@/lib/reminders/config";
import { ReminderFields } from "./reminder-fields";
import { RecurrenceFields } from "./recurrence-fields";
import { isDate, planningLabels, type Planning, type TaskDefaults } from "@/lib/tasks/input";

export const fieldClass = "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary sm:text-sm";

type Category = { id: string; name: string; color: string };
export type EditableTask = { id: string; title: string; notes: string | null; priority: TaskDefaults["defaultPriority"]; scheduledTime: string | null; hasCheckbox: boolean; isEvent: boolean; completedLocal?: string; reminders?:ReminderConfig[] };
type Props = { defaultSnooze?:number; recurringRule?:RecurrenceRule; seriesStart?:string; planLocked?: boolean; edit?: EditableTask; onSaved?: () => void; onCancel?: () => void; onDirty?: (dirty: boolean) => void;  defaults: TaskDefaults; initialPlanning: Planning; categories: Category[]; initialCategory?: string; today: string; cancelHref: string };

export function TaskForm({ defaults, initialPlanning, categories, initialCategory, today, cancelHref, edit, onSaved, onCancel, onDirty, planLocked, recurringRule, seriesStart, defaultSnooze=60 }: Props) {
  const router=useRouter();
  const [state, action, pending] = useActionState(async (previous: TaskActionState, form: FormData) => {
    try {
    const result = edit ? await updateTaskAction(edit.id, previous, form) : await createTaskAction(false, previous, form);
    if (edit && result.createdId) { onDirty?.(false); onSaved?.(); }
    else if(!edit && result.createdId && result.destination)router.push(result.destination);
    return result;
    } catch {return {error:"No pudimos confirmar el guardado. Revisá la conexión y consultá la lista antes de reintentar."};}
  }, {} as TaskActionState);
  const [planning, setPlanning] = useState("date" in initialPlanning ? "date" : initialPlanning.list);
  const [title, setTitle] = useState(edit?.title ?? "");
  const [date, setDate] = useState("date" in initialPlanning ? initialPlanning.date : today);
  const [category, setCategory] = useState(initialCategory ?? "");
  const [priority, setPriority] = useState(edit?.priority ?? defaults.defaultPriority);
  const [time, setTime] = useState(edit?.scheduledTime?.slice(0,5) ?? "");
  const [hasCheckbox, setHasCheckbox] = useState(edit?.hasCheckbox ?? true);
  const [isEvent, setIsEvent] = useState(edit?.isEvent ?? false);
  const [notes, setNotes] = useState(edit?.notes ?? "");
  const [completion, setCompletion] = useState(edit?.completedLocal ?? "");
  const [reminders,setReminders]=useState<ReminderConfig[]>(edit?.reminders??[]);
  const [scope,setScope]=useState<SeriesScope>("single");
  const [changeRule,setChangeRule]=useState(false);
  const dirty = !!edit && (scope!=="single" || changeRule || JSON.stringify(reminders)!==JSON.stringify(edit.reminders??[]) || title !== edit.title || planning !== ("date" in initialPlanning ? "date" : initialPlanning.list) || (planning === "date" && date !== ("date" in initialPlanning ? initialPlanning.date : today)) || category !== (initialCategory ?? "") || priority !== edit.priority || time !== (edit.scheduledTime?.slice(0,5) ?? "") || hasCheckbox !== edit.hasCheckbox || isEvent !== edit.isEvent || notes !== (edit.notes ?? "") || completion !== (edit.completedLocal ?? ""));
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  return (
    <form action={action} className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
      {recurringRule && <fieldset className="space-y-2 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-medium">¿Qué apariciones querés editar?</legend>
        {Object.entries(scopeLabels).map(([value,label])=><label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="scope" value={value} checked={scope===value} onChange={()=>{setScope(value as SeriesScope);setChangeRule(false);if(value!=="single"&&"date" in initialPlanning)setDate(initialPlanning.date);}} className="accent-primary"/>{label}</label>)}
        {scope!=="single"&&<p className="text-xs text-muted-foreground">Los ticks y datos de las apariciones ya completadas se conservan.</p>}
      </fieldset>}
      <div className="space-y-2">
        <label htmlFor="task-title" className="text-sm font-medium">Nombre <span className="text-primary">*</span></label>
        <input id="task-title" name="title" value={title} onChange={event => setTitle(event.target.value)} required maxLength={250} placeholder="¿Qué tenés que hacer?" className={fieldClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="task-planning" className="text-sm font-medium">Planificación</label>
          <select id="task-planning" name="planning" disabled={planLocked} value={planning} onChange={event => setPlanning(event.target.value as typeof planning)} className={fieldClass}>
            {Object.entries(planningLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="date">Fecha concreta</option>
          </select>
          {planLocked && <input type="hidden" name="planning" value={planning}/> }
        </div>
        <div className="space-y-2">
          <label htmlFor="task-category" className="text-sm font-medium">Categoría</label>
          <select id="task-category" name="categoryId" value={category} onChange={event => setCategory(event.target.value)} className={fieldClass}>
            <option value="">Sin categoría</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
        {planning === "date" && <div className="space-y-2 sm:col-span-2">
          <label htmlFor="task-date" className="text-sm font-medium">Fecha</label>
          <input id="task-date" name="date" type="date" required readOnly={planLocked && scope!=="single"} value={date} onChange={event => setDate(event.target.value)} className={fieldClass} />
        </div>}
      </div>
      <details open={edit ? true : undefined} className="group rounded-lg border border-border">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg p-3 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-ring">
          Más opciones <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-4 border-t border-border p-3 sm:p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="task-priority" className="text-sm font-medium">Prioridad</label>
              <select id="task-priority" name="priority" value={priority} onChange={event => setPriority(event.target.value as typeof priority)} className={fieldClass}>
                <option value="high">Alta</option><option value="medium">Media</option><option value="low">Baja</option>
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="task-time" className="text-sm font-medium">Hora</label>
              <input id="task-time" name="time" type="time" value={time} onChange={event => setTime(event.target.value)} className={fieldClass} />
            </div>
          </div>
          <input type="hidden" name="checkboxConfigured" value="1" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm">
              <input name="hasCheckbox" type="checkbox" checked={hasCheckbox} onChange={event => setHasCheckbox(event.target.checked)} className="size-5 accent-primary" /> Permitir tick
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm">
              <input name="isEvent" type="checkbox" checked={isEvent} onChange={event => setIsEvent(event.target.checked)} className="size-5 accent-primary" /> Es un evento
            </label>
          </div>
          {edit?.completedLocal && hasCheckbox && scope==="single" && <div className="space-y-2">
            <label htmlFor="task-completed" className="text-sm font-medium">Fecha y hora de finalización</label>
            <input id="task-completed" type="datetime-local" name="completedAt" required value={completion} onChange={event => setCompletion(event.target.value)} className={fieldClass} />
          </div>}
          <ReminderFields reminders={reminders} onChange={setReminders} hasDate={planning==="date"&&isDate(date)} scheduledTime={time} defaultSnooze={defaultSnooze} fieldClass={fieldClass}/>
          {!edit && planning==="date" && isDate(date) && <RecurrenceFields key={date} date={date} fieldClass={fieldClass}/>}
          {recurringRule && scope!=="single" && <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={changeRule} onChange={e=>setChangeRule(e.target.checked)} className="accent-primary"/> Cambiar patrón de repetición</label>
            {changeRule && <RecurrenceFields key={scope} initial={recurringRule} date={scope==="all"?seriesStart??date:date} fieldClass={fieldClass}/>}
          </div>}
          <div className="space-y-2">
            <label htmlFor="task-notes" className="text-sm font-medium">Notas</label>
            <textarea id="task-notes" name="notes" value={notes} onChange={event => setNotes(event.target.value)} rows={3} maxLength={10000} placeholder="Detalles opcionales" className={fieldClass + " resize-y"} />
          </div>
        </div>
      </details>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        {edit ? <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Cancelar</Button> : <Button asChild variant="outline"><Link href={cancelHref}>Cancelar</Link></Button>}
        <Button type="submit" disabled={pending || !title.trim()}>{edit ? <Save size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}{pending ? "Guardando…" : edit ? "Guardar" : "Guardar tarea"}</Button>
      </div>
    </form>
  );
}
