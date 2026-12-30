import type { Item } from "@/db/schema";
import type { Planning } from "@/lib/tasks/input";
import { toTaskRow } from "@/lib/tasks/rows";
import type { RowCategory } from "./task-row";
import { TaskListClient } from "./task-list-client";

export function TaskList({ tasks, categories, planning }: { tasks: Item[]; categories: RowCategory[]; planning: Planning }) {
  return <TaskListClient tasks={tasks.map(toTaskRow)} categories={categories.map(({ id, name, color }) => ({ id, name, color }))} planning={planning} />;
}
