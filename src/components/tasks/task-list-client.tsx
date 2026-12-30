"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { Planning } from "@/lib/tasks/input";
import { orderTaskRows, pendingCount, type TaskRowData } from "@/lib/tasks/rows";
import { setTaskCompletionAction } from "@/lib/tasks/actions";
import { TaskRow, type RowCategory } from "./task-row";
import { QuickAdd } from "./quick-add";

export function TaskListClient({ tasks, categories, planning }: { tasks: TaskRowData[]; categories: RowCategory[]; planning: Planning }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [optimistic, updateOptimistic] = useOptimistic(tasks,
    (rows, change: { id: string; completed: boolean }) => rows.map(row => row.id === change.id && row.hasCheckbox ? { ...row, completed: change.completed } : row));
  const categoryMap = new Map(categories.map(category => [category.id, category]));
  const ordered = orderTaskRows(optimistic);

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

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <span role="status" className="sr-only">{pendingCount(ordered)} tareas pendientes</span>
      {ordered.length ? <ul className="divide-y divide-border">
        {ordered.map(task => <TaskRow key={task.id} task={task} category={task.categoryId ? categoryMap.get(task.categoryId) : undefined} busy={pending} onToggle={toggle} />)}
      </ul> : <p className="px-3 py-4 text-sm text-muted-foreground">No hay tareas todavía.</p>}
      {error && <p role="alert" className="px-3 py-2 text-xs text-destructive">{error}</p>}
      <div className="border-t border-border"><QuickAdd planning={planning} /></div>
    </div>
  );
}
