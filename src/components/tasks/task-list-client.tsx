"use client";

import { useOptimistic, useState, useTransition } from "react";
import { planningKey, type Planning } from "@/lib/tasks/input";
import { orderTaskRows, pendingCount, type TaskRowData } from "@/lib/tasks/rows";
import { setTaskCompletionAction, moveTaskAction, setListSortAction } from "@/lib/tasks/actions";
import { TaskRow, type RowCategory } from "./task-row";
import type { DropTarget } from "./drag-handle";
import { QuickAdd } from "./quick-add";

export function TaskListClient({ tasks, categories, planning, mode, showQuickAdd, compact }: { tasks: TaskRowData[]; categories: RowCategory[]; planning: Planning; mode: "manual" | "priority"; showQuickAdd: boolean; compact?:boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [optimistic, updateOptimistic] = useOptimistic(tasks,
    (rows, change: { id: string; completed: boolean }) => rows.map(row => row.id === change.id && row.hasCheckbox ? { ...row, completed: change.completed } : row));
  const categoryMap = new Map(categories.map(category => [category.id, category]));
  const ordered = orderTaskRows(optimistic, mode);
  const key = planningKey(planning);

  function toggle(id: string, completed: boolean) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      updateOptimistic({ id, completed });
      try {
        const result = await setTaskCompletionAction(id, completed);
        if (result.error) setError(result.error);
      } catch {
        setError("No pudimos actualizar la tarea. Volvé a intentarlo.");
      }
    });
  }

  function command(run: () => Promise<{error?: string}>) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      try { const result=await run(); if(result.error)setError(result.error); }
      catch { setError("No pudimos guardar el cambio."); }
    });
  }
  function drop(id: string, target: DropTarget) {
    if (target.key===key && mode!=="manual") return;
    if(target.key!==key && tasks.find(t=>t.id===id)?.isRecurring){setError("Por ahora no se puede mover una aparición a otra fecha.");return;}
    command(()=>moveTaskAction(id,target.key,target.targetId,target.after));
  }
  function step(id: string, direction: -1|1) {
    const row=ordered.find(item=>item.id===id);
    if (!row) return;
    const group=ordered.filter(item=>item.completed===row.completed);
    const target=group[group.findIndex(item=>item.id===id)+direction];
    if (target) drop(id,{key,targetId:target.id,after:direction===1});
  }
  return (
    <div data-list-key={key} data-sort-mode={mode} className="rounded-xl border border-border bg-card data-[drop-highlight=true]:ring-2 data-[drop-highlight=true]:ring-primary">
      {(!compact||ordered.length>1) && <div className="flex justify-end border-b border-border px-2 py-1">
        <select aria-label="Orden de la lista" value={mode} disabled={pending} onChange={e => command(()=>setListSortAction(key,e.target.value as "manual"|"priority"))} className="rounded-md bg-background px-2 py-1.5 text-xs text-muted-foreground">
          <option value="manual">Orden manual</option><option value="priority">Por prioridad</option>
        </select>
      </div>}
      <span role="status" className="sr-only">{pendingCount(ordered)} tareas pendientes</span>
      {ordered.length ? <ul className="divide-y divide-border">
        {ordered.map(task => <TaskRow key={task.id} task={task} category={task.categoryId ? categoryMap.get(task.categoryId) : undefined} busy={pending} onToggle={toggle} manual={mode==="manual"} onDrop={target=>drop(task.id,target)} onMove={destination=>command(()=>moveTaskAction(task.id,destination))} onStep={direction=>step(task.id,direction)} />)}
      </ul> : <p className="px-3 py-4 text-sm text-muted-foreground">{compact?"Sin tareas":"No hay tareas todavía."}</p>}
      {error && <p role="alert" className="px-3 py-2 text-xs text-destructive">{error}</p>}
      {showQuickAdd && <div className="border-t border-border"><QuickAdd planning={planning} /></div>}
    </div>
  );
}
