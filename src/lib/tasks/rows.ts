import type { Item } from "@/db/schema";

export type TaskRowData = Pick<Item, "id" | "title" | "hasCheckbox" | "isEvent" | "priority" | "categoryId" | "scheduledTime" | "manualOrder"> & {
  completed: boolean;
  createdAt: string;
  isRecurring?: boolean;
  hasReminder?: boolean;
  canComplete?: boolean;
};

export function toTaskRow(task: Item, today?: string): TaskRowData {
  const { id, title, hasCheckbox, isEvent, priority, categoryId, scheduledTime, manualOrder } = task;
  return { id, title, hasCheckbox, isEvent, priority, categoryId, scheduledTime, manualOrder, completed: hasCheckbox && task.completedAt !== null, createdAt: task.createdAt.toISOString(), isRecurring: !!task.seriesId, hasReminder:task.reminders.length>0, canComplete: !task.seriesId || !today || !task.scheduledDate || task.scheduledDate <= today };
}

export function orderTaskRows(rows: readonly TaskRowData[], mode: "manual" | "priority" = "manual") {
  const rank = {high:0,medium:1,low:2};
  return [...rows].sort((a,b) => Number(a.completed) - Number(b.completed) || (mode === "priority" ? rank[a.priority] - rank[b.priority] : 0) || a.manualOrder - b.manualOrder || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
}

export function pendingCount(rows: readonly TaskRowData[]) {
  return rows.filter(row => row.hasCheckbox && !row.completed).length;
}
