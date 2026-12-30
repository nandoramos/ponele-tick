"use client";

import Link from "next/link";
import { Bell, CalendarDays, Flag, Repeat2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskRowData } from "@/lib/tasks/rows";

export type RowCategory = { id: string; name: string; color: string };

export function TaskRow({ task, category, busy, onToggle }: { task: TaskRowData; category?: RowCategory; busy: boolean; onToggle: (id: string, completed: boolean) => void }) {
  return (
    <li className={cn("flex min-h-11 items-center gap-1.5 px-2 py-1", task.completed && "bg-background/25")}>
      {task.hasCheckbox ? (
        <label className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-secondary">
          <input type="checkbox" checked={task.completed} disabled={busy || task.canComplete === false}
            aria-label={(task.completed ? "Desmarcar " : "Completar ") + task.title}
            onChange={event => onToggle(task.id, event.target.checked)}
            className="size-[19px] cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed" />
        </label>
      ) : <span className="size-9 shrink-0" aria-hidden="true" />}
      <Link href={"/tareas/" + task.id} onClick={event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { try { sessionStorage.setItem("tick-origin:" + task.id, window.location.pathname + window.location.search); } catch {} } }} className="flex min-h-9 min-w-0 flex-1 items-center rounded-md focus-visible:outline-2 focus-visible:outline-ring hover:text-primary">
        <span className={cn("line-clamp-2 break-words text-sm leading-snug", task.completed && "text-muted-foreground line-through")}>{task.title}</span>
      </Link>
      <div className="flex shrink-0 items-center gap-1.5 pr-1 sm:gap-2">
        {task.scheduledTime && <span className="text-xs tabular-nums text-muted-foreground">{task.scheduledTime.slice(0, 5)}</span>}
        {category && <span className="size-2.5 rounded-full" role="img" aria-label={category.name} title={category.name} style={{ backgroundColor: category.color }} />}
        {task.priority === "high" && <Flag size={14} className="text-rose-400" aria-label="Prioridad alta" />}
        {task.priority === "low" && <Flag size={14} className="text-sky-400" aria-label="Prioridad baja" />}
        {task.isEvent && <CalendarDays size={16} className="text-muted-foreground" aria-label="Evento" />}
        {task.isRecurring && <Repeat2 size={16} className="text-muted-foreground" aria-label="Recurrente" />}
        {task.hasReminder && <Bell size={15} className="text-muted-foreground" aria-label="Recordatorio" />}
      </div>
    </li>
  );
}
