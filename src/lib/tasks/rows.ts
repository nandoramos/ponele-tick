import type { Item } from "@/db/schema";

export type TaskRowData = Pick<Item, "id" | "title" | "hasCheckbox" | "isEvent" | "priority" | "categoryId" | "scheduledTime" | "manualOrder"> & {
  completed: boolean;
  createdAt: string;
  isRecurring?: boolean;
  hasReminder?: boolean;
  canComplete?: boolean;
};

export function toTaskRow(task: Item): TaskRowData {
  const { id, title, hasCheckbox, isEvent, priority, categoryId, scheduledTime, manualOrder } = task;
  return { id, title, hasCheckbox, isEvent, priority, categoryId, scheduledTime, manualOrder, completed: hasCheckbox && task.completedAt !== null, createdAt: task.createdAt.toISOString() };
}

export function orderTaskRows(rows: readonly TaskRowData[]) {
  return [...rows].sort((a,b) => Number(a.completed) - Number(b.completed) || a.manualOrder - b.manualOrder || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
}

export function pendingCount(rows: readonly TaskRowData[]) {
  return rows.filter(row => row.hasCheckbox && !row.completed).length;
}
