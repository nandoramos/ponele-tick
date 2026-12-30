"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createTaskAction, type TaskActionState } from "@/lib/tasks/actions";
import { planningLabels, type Planning, type TaskDefaults } from "@/lib/tasks/input";

export const fieldClass = "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary sm:text-sm";

type Category = { id: string; name: string; color: string };
type Props = { defaults: TaskDefaults; initialPlanning: Planning; categories: Category[]; initialCategory?: string; today: string; cancelHref: string };

export function TaskForm({ defaults, initialPlanning, categories, initialCategory, today, cancelHref }: Props) {
  const [state, action, pending] = useActionState(createTaskAction.bind(null, false), {} as TaskActionState);
  const [planning, setPlanning] = useState("date" in initialPlanning ? "date" : initialPlanning.list);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("date" in initialPlanning ? initialPlanning.date : today);
  const [category, setCategory] = useState(initialCategory ?? "");
  const [priority, setPriority] = useState(defaults.defaultPriority);
  const [time, setTime] = useState("");
  const [hasCheckbox, setHasCheckbox] = useState(true);
  const [isEvent, setIsEvent] = useState(false);
  const [notes, setNotes] = useState("");
  return (
    <form action={action} className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="space-y-2">
        <label htmlFor="task-title" className="text-sm font-medium">Nombre <span className="text-primary">*</span></label>
        <input id="task-title" name="title" value={title} onChange={event => setTitle(event.target.value)} required maxLength={250} placeholder="¿Qué tenés que hacer?" className={fieldClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="task-planning" className="text-sm font-medium">Planificación</label>
          <select id="task-planning" name="planning" value={planning} onChange={event => setPlanning(event.target.value as typeof planning)} className={fieldClass}>
            {Object.entries(planningLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="date">Fecha concreta</option>
          </select>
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
          <input id="task-date" name="date" type="date" required value={date} onChange={event => setDate(event.target.value)} className={fieldClass} />
        </div>}
      </div>
      <details className="group rounded-lg border border-border">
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
          <div className="space-y-2">
            <label htmlFor="task-notes" className="text-sm font-medium">Notas</label>
            <textarea id="task-notes" name="notes" value={notes} onChange={event => setNotes(event.target.value)} rows={3} maxLength={10000} placeholder="Detalles opcionales" className={fieldClass + " resize-y"} />
          </div>
        </div>
      </details>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button asChild variant="outline"><Link href={cancelHref}>Cancelar</Link></Button>
        <Button type="submit" disabled={pending || !title.trim()}><Plus size={17} aria-hidden="true" />{pending ? "Guardando…" : "Guardar tarea"}</Button>
      </div>
    </form>
  );
}
