import { CalendarDays, CheckSquare, Square, Flag } from "lucide-react";
import type { Item } from "@/db/schema";
import { cn } from "@/lib/utils";
import type { Planning } from "@/lib/tasks/input";
import { QuickAdd } from "./quick-add";

type Category = { id: string; name: string; color: string };

export function TaskList({ tasks, categories, planning }: { tasks: Item[]; categories: Category[]; planning: Planning }) {
  const categoryMap = new Map(categories.map(category => [category.id, category]));
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {tasks.length > 0 ? <ul className="divide-y divide-border">
        {tasks.map(task => {
          const category = task.categoryId ? categoryMap.get(task.categoryId) : undefined;
          return <li key={task.id} className="flex min-h-11 items-center gap-2.5 px-3 py-2">
            {task.hasCheckbox && (task.completedAt
              ? <CheckSquare className="shrink-0 text-primary" size={19} aria-label="Completada" />
              : <Square className="shrink-0 text-muted-foreground" size={19} aria-label="Pendiente" />)}
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {task.scheduledTime && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{task.scheduledTime.slice(0, 5)}</span>}
              <span className={cn("line-clamp-2 min-w-0 break-words text-sm", task.completedAt && "text-muted-foreground line-through")}>{task.title}</span>
            </div>
            {category && <span className="size-2.5 shrink-0 rounded-full" role="img" aria-label={category.name} title={category.name} style={{ backgroundColor: category.color }} />}
            {task.priority === "high" && <Flag size={15} className="shrink-0 text-rose-400" aria-label="Prioridad alta" />}
            {task.priority === "low" && <Flag size={15} className="shrink-0 text-sky-400" aria-label="Prioridad baja" />}
            {task.isEvent && <CalendarDays size={17} className="shrink-0 text-muted-foreground" aria-label="Evento" />}
          </li>;
        })}
      </ul> : <p className="px-3 py-4 text-sm text-muted-foreground">No hay tareas todavía.</p>}
      <div className="border-t border-border">
        <QuickAdd planning={planning} />
      </div>
    </div>
  );
}
