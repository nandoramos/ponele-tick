"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Copy, Pencil, Trash2, ArrowRightLeft, Repeat2, Archive, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reminderLabel,durationLabel } from "@/lib/reminders/config";
import { scopeLabels, type SeriesScope } from "@/lib/recurrence/series";
import type { RecurrenceRule } from "@/lib/recurrence/rules";
import { TaskForm, type EditableTask } from "./task-form";
import { archiveTaskAction, duplicateTaskAction, setTaskCompletionAction, trashTaskAction } from "@/lib/tasks/actions";
import { formatDay, planningLabels, type Planning, type TaskDefaults } from "@/lib/tasks/input";

type Props = { defaultSnooze?:number; recurringRule?:RecurrenceRule; seriesStart?:string; recurringSummary?: string; canComplete?: boolean; task: EditableTask & { completed: boolean; categoryId: string | null }; planning: Planning; categories: { id: string; name: string; color: string }[]; defaults: TaskDefaults; today: string; fallback: string; formattedCompletion?: string };

export function TaskDetail({ task, planning, categories, defaults, today, fallback, formattedCompletion, recurringSummary, canComplete, recurringRule, seriesStart, defaultSnooze=60 }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const [archiveScope,setArchiveScope]=useState<"single"|"all"|null>(null);
  const [trashScope,setTrashScope]=useState<SeriesScope|null>(null);
  const [error, setError] = useState("");
  const leaving = useRef(false);
  const category = categories.find(c => c.id === task.categoryId);
  function confirmDiscard() { return !dirty || window.confirm("Tenés cambios sin guardar. ¿Descartarlos?"); }
  function back() {
    if (!confirmDiscard()) return;
    leaving.current = true;
    setDirty(false);
    try {
      const origin = sessionStorage.getItem("tick-origin:" + task.id);
      if (origin) { sessionStorage.removeItem("tick-origin:" + task.id); router.back(); return; }
    } catch {}
    router.push(fallback);
  }
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    let returning = false;
    const pop = (event: PopStateEvent) => {
      if (leaving.current || returning) { returning = false; return; }
      if (!window.confirm("Tenés cambios sin guardar. ¿Descartarlos?")) {
        event.stopImmediatePropagation();
        returning = true;
        window.history.forward();
      }
    };
    window.addEventListener("beforeunload", unload);
    window.addEventListener("popstate", pop, true);
    return () => { window.removeEventListener("beforeunload", unload); window.removeEventListener("popstate", pop, true); };
  }, [dirty]);

  function archive(wholeSeries?:boolean){
    if(pending)return;
    if(recurringRule&&wholeSeries===undefined){setArchiveScope("single");setTrashScope(null);return;}
    setError("");startTransition(async()=>{try{const result=await archiveTaskAction(task.id,wholeSeries??false);if(result.error)setError(result.error);else back();}catch{setError("No pudimos archivar la tarea.");}});
  }

  function run(kind: "toggle" | "duplicate" | "trash", scope?:SeriesScope) {
    if (pending) return;
    if (kind === "trash" && recurringRule && !scope) {setTrashScope("single");setArchiveScope(null);return;}
    if (kind === "trash" && !recurringRule && !window.confirm("¿Enviar esta tarea a la papelera?")) return;
    setError("");
    startTransition(async () => {
      try {
        if (kind === "toggle") {
          const result = await setTaskCompletionAction(task.id, !task.completed);
          if (result.error) setError(result.error);
        } else if (kind === "duplicate") {
          const result = await duplicateTaskAction(task.id);
          if (result.error) setError(result.error);
          else if (result.createdId) {
            try { const origin = sessionStorage.getItem("tick-origin:" + task.id); if (origin) sessionStorage.setItem("tick-origin:" + result.createdId, origin); } catch {}
            router.replace("/tareas/" + result.createdId);
          }
        } else {
          const result = await trashTaskAction(task.id, scope??"single");
          if (result.error) setError(result.error);
          else back();
        }
      } catch { setError("No pudimos completar la acción."); }
    });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-4 py-5 sm:px-8 sm:py-8">
      <header className="mb-5 flex items-center justify-between gap-3">
        <button type="button" onClick={back} className="inline-flex min-h-10 items-center gap-2 text-sm text-primary"><ArrowLeft size={18} aria-hidden="true" /> Volver</button>
        {!editing && <Button onClick={() => { setError(""); setEditing(true); }} disabled={pending}><Pencil size={16} aria-hidden="true" /> Editar</Button>}
      </header>
      {editing ? <>
        <h1 className="mb-4 text-xl font-bold">Editar tarea</h1>
        <TaskForm defaultSnooze={defaultSnooze} planLocked={!!recurringSummary} recurringRule={recurringRule} seriesStart={seriesStart} edit={task} onDirty={setDirty} onSaved={() => { setDirty(false); setEditing(false); }} onCancel={() => { setDirty(false); setEditing(false); }} defaults={defaults} initialPlanning={planning} categories={categories} initialCategory={task.categoryId ?? undefined} today={today} cancelHref={fallback} />
      </> : <>
        <div className="mb-4 flex items-start gap-3">
          {task.hasCheckbox && <input type="checkbox" aria-label={task.completed ? "Desmarcar tarea" : "Completar tarea"} checked={task.completed} onChange={() => run("toggle")} disabled={pending || canComplete===false} className="task-tick mt-1 size-6 shrink-0 cursor-pointer" />}
          <h1 className={"min-w-0 break-words text-2xl font-bold " + (task.completed ? "line-through text-muted-foreground" : "")}>{task.title}</h1>
        </div>
        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
          {task.isEvent && <p className="flex items-center gap-2 text-sm"><CalendarDays size={18} aria-hidden="true" /> Evento</p>}
          {recurringSummary && <p className="flex items-center gap-2 text-sm"><Repeat2 size={18} /> {recurringSummary}</p>}
          {canComplete===false && <p className="text-xs text-muted-foreground">Podés completar esta aparición cuando llegue su día.</p>}
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Planificación</dt><dd className="capitalize">{"date" in planning ? formatDay(planning.date) : planningLabels[planning.list]}</dd></div>
            {task.scheduledTime && <div><dt className="text-muted-foreground">Hora</dt><dd>{task.scheduledTime.slice(0,5)}</dd></div>}
            <div><dt className="text-muted-foreground">Categoría</dt><dd>{category?.name ?? "Sin categoría"}</dd></div>
            <div><dt className="text-muted-foreground">Prioridad</dt><dd>{{ high:"Alta",medium:"Media",low:"Baja" }[task.priority]}</dd></div>
            <div><dt className="text-muted-foreground">Tick</dt><dd>{task.hasCheckbox ? task.completed ? "Completada" : "Pendiente" : "Sin checkbox"}</dd></div>
            {task.completed && formattedCompletion && <div><dt className="text-muted-foreground">Completada el</dt><dd>{formattedCompletion}</dd></div>}
          </dl>
          {!!task.reminders?.length&&<div className="space-y-2 border-t border-border pt-3">
            <h2 className="flex items-center gap-2 text-sm font-medium"><Bell size={16}/> Recordatorios</h2>
            {task.reminders.map(reminder=><div key={reminder.id} className="text-sm"><p>{reminderLabel(reminder)}</p>{reminder.message&&<p className="text-muted-foreground">{reminder.message}</p>}<p className="text-xs text-muted-foreground">Posponer {durationLabel(reminder.snoozeMinutes??defaultSnooze)}</p></div>)}
          </div>}
          {task.notes && <div className="border-t border-border pt-3"><h2 className="mb-1 text-sm font-medium">Notas</h2><p className="whitespace-pre-wrap break-words text-sm">{task.notes}</p></div>}
        </section>
        <div className="mt-4 flex flex-wrap gap-2">
          {!recurringSummary && <Button variant="outline" disabled={pending} onClick={() => setEditing(true)}><ArrowRightLeft size={16} aria-hidden="true" /> Mover</Button>}
          <Button variant="outline" disabled={pending} onClick={() => run("duplicate")}><Copy size={16} aria-hidden="true" /> Duplicar</Button>
          <Button variant="outline" disabled={pending} onClick={()=>archive()}><Archive size={16} aria-hidden="true"/> Archivar</Button>
          <Button variant="outline" disabled={pending} className="text-destructive" onClick={() => run("trash")}><Trash2 size={16} aria-hidden="true" /> Enviar a papelera</Button>
        </div>
        {archiveScope&&<section className="mt-4 space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="font-semibold">¿Qué querés archivar?</h2>
          {(["single","all"] as const).map(value=><label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="archive-scope" checked={archiveScope===value} onChange={()=>setArchiveScope(value)}/>{value==="single"?"Solo esta vez":"Toda la serie"}</label>)}
          <div className="flex gap-2"><Button variant="outline" disabled={pending} onClick={()=>setArchiveScope(null)}>Cancelar</Button><Button disabled={pending} onClick={()=>archive(archiveScope==="all")}>Archivar</Button></div>
        </section>}
        {trashScope && <section className="mt-4 space-y-3 rounded-xl border border-destructive/40 bg-card p-4" role="group" aria-label="Alcance de eliminación">
          <h2 className="font-semibold">¿Qué apariciones querés enviar a la papelera?</h2>
          {Object.entries(scopeLabels).map(([value,label])=><label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="trash-scope" checked={trashScope===value} onChange={()=>setTrashScope(value as SeriesScope)}/> {label}</label>)}
          <div className="flex gap-2"><Button variant="outline" onClick={()=>setTrashScope(null)} disabled={pending}>Cancelar</Button><Button variant="outline" className="text-destructive" disabled={pending} onClick={()=>run("trash",trashScope)}>Confirmar eliminación</Button></div>
        </section>}
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </>}
    </main>
  );
}
