import type { Item } from "@/db/schema";
import { localDate, planningKey, type Planning } from "@/lib/tasks/input";
import { toTaskRow } from "@/lib/tasks/rows";
import type { RowCategory } from "./task-row";
import { TaskListClient } from "./task-list-client";

export function TaskList({ tasks, categories, planning, settings, showQuickAdd = true }: { tasks: Item[]; categories: RowCategory[]; planning: Planning; showQuickAdd?: boolean; settings?: {sortMode:"manual"|"priority";listSortModes:Record<string,"manual"|"priority">; timezone?:string|null} }) {
  return <TaskListClient tasks={tasks.map(task=>toTaskRow(task,localDate(settings?.timezone??undefined)))} categories={categories.map(({ id, name, color }) => ({ id, name, color }))} planning={planning} showQuickAdd={showQuickAdd} mode={settings?.listSortModes?.[planningKey(planning)] ?? settings?.sortMode ?? "manual"} />;
}
