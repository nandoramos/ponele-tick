"use client";

import Link from "next/link";
import { Bell, CalendarDays, Flag, Repeat2, Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";
import { DragHandle, type DropTarget } from "./drag-handle";
import type { TaskRowData } from "@/lib/tasks/rows";

export type RowCategory = { id: string; name: string; color: string };

export function TaskRow({ task, category, busy, onToggle, onDrop, onMove, onStep, manual, context, planKey, planMode }: { task: TaskRowData; category?: RowCategory; busy: boolean; onToggle: (id: string, completed: boolean) => void; onDrop: (target: DropTarget) => void; onMove: (key: string) => void; onStep: (direction: -1 | 1) => void; manual: boolean; context?:string; planKey?:string; planMode?:"manual"|"priority" }) {
  return (
    <li data-task-id={task.id} data-list-key={planKey} data-sort-mode={planMode} className={cn("flex min-h-11 items-center gap-1 px-1 py-1 data-[drop-highlight=true]:bg-primary/15", task.completed && "bg-background/25")}>
      <DragHandle id={task.id} disabled={busy} onDrop={onDrop} />
      {task.hasCheckbox ? (
        <label className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-secondary">
          <input type="checkbox" checked={task.completed} disabled={busy || task.canComplete === false}
            aria-label={(task.completed ? "Desmarcar " : "Completar ") + task.title}
            onChange={event => onToggle(task.id, event.target.checked)}
            className="task-tick size-[19px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed" />
        </label>
      ) : <span className="size-9 shrink-0" aria-hidden="true" />}
      <Link href={"/tareas/" + task.id} onClick={event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { try { sessionStorage.setItem("tick-origin:" + task.id, window.location.pathname + window.location.search); } catch {} } }} className="flex min-h-9 min-w-0 flex-1 items-center rounded-md focus-visible:outline-2 focus-visible:outline-ring hover:text-primary">
        <span className="min-w-0 flex-1">
          <span className={cn(context?"block truncate":"line-clamp-2 break-words","text-sm leading-snug", task.completed && "text-muted-foreground line-through")}>{task.title}</span>
          {context&&<span className="block truncate text-xs text-muted-foreground">{context}</span>}
        </span>
      </Link>
      <div className="flex shrink-0 items-center gap-1.5 pr-1 sm:gap-2">
        {task.scheduledTime && <span className="text-xs tabular-nums text-muted-foreground">{task.scheduledTime.slice(0, 5)}</span>}
        {category && <span className="size-2.5 rounded-full" role="img" aria-label={category.name} title={category.name} style={{ backgroundColor: category.color }} />}
        {task.priority === "high" && <Flag size={14} className="text-destructive" aria-label="Prioridad alta" />}
        {task.priority === "low" && <Flag size={14} className="text-muted-foreground" aria-label="Prioridad baja" />}
        {task.isEvent && <CalendarDays size={16} className="text-muted-foreground" aria-label="Evento" />}
        {task.isRecurring && <Repeat2 size={16} className="text-muted-foreground" aria-label="Recurrente" />}
        {task.hasReminder && <Bell size={15} className="text-muted-foreground" aria-label="Recordatorio" />}
      </div>
      {((!task.isRecurring&&!task.hasReminder)||manual)&&<details className="relative">
        <summary aria-label={"Acciones de " + task.title} className="grid size-7 cursor-pointer list-none place-items-center rounded text-muted-foreground hover:bg-secondary"><Ellipsis size={17} aria-hidden="true" /></summary>
        <div className="absolute right-0 top-8 z-20 min-w-40 rounded-lg border border-border bg-popover p-1 shadow-xl text-sm">
          {manual && <>{([-1,1] as const).map(direction => <button key={direction} type="button" disabled={busy} onClick={event => {event.currentTarget.closest("details")?.removeAttribute("open");onStep(direction);}} className="block w-full rounded px-3 py-2 text-left hover:bg-secondary">{direction===-1?"Subir":"Bajar"}</button>)}</>}
          {!task.isRecurring && !task.hasReminder && (["week","month","someday"] as const).map(list => <button key={list} type="button" disabled={busy} onClick={event=>{event.currentTarget.closest("details")?.removeAttribute("open");onMove("list:"+list);}} className="block w-full rounded px-3 py-2 text-left hover:bg-secondary">Mover a {{week:"Esta semana",month:"Este mes",someday:"Algún día"}[list]}</button>)}
        </div>
      </details>}
    </li>
  );
}
