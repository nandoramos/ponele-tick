import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { TaskList } from "@/components/tasks/task-list";
import { MidnightRefresh } from "@/components/tasks/midnight-refresh";
import { formatDay, localDate, validTimezone } from "@/lib/tasks/input";
import { shiftDate } from "@/lib/tasks/dates";

export default async function Hoy() {
  await requireAuthenticatedUser();
  const repo = process.env.DATABASE_URL ? await getMyRepository() : null;
  const settings = repo ? await repo.getPreferences() : undefined;
  const timezone = validTimezone(settings?.timezone);
  const today = localDate(timezone);
  const tomorrow = shiftDate(today, 1);
  const [datedTasks, weeklyTasks, categories] = repo ? await Promise.all([
    repo.listDateRange(today, tomorrow), repo.listActiveItems({ list: "week" }), repo.listCategories(),
  ]) : [[], [], []];
  const dailyTasks = datedTasks.filter(task => task.scheduledDate === today);
  const tomorrowTasks = datedTasks.filter(task => task.scheduledDate === tomorrow);
  return (
    <>
      <MidnightRefresh day={today} timezone={timezone} />
      <ViewHeading title="Hoy"><span className="capitalize">{formatDay(today)}</span></ViewHeading>
      <div className="grid gap-6">
        <section aria-labelledby="hoy-titulo">
          <h2 id="hoy-titulo" className="mb-3 text-sm font-semibold">Tareas de hoy</h2>
          <TaskList settings={settings} tasks={dailyTasks} categories={categories} planning={{ date: today }} />
        </section>
        <section aria-labelledby="manana-titulo">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 id="manana-titulo" className="text-sm font-semibold">Mañana</h2>
            <span className="text-xs capitalize text-muted-foreground">{formatDay(tomorrow)}</span>
          </div>
          <TaskList settings={settings} tasks={tomorrowTasks} categories={categories} planning={{ date: tomorrow }} />
        </section>
        <section aria-labelledby="semana-titulo">
          <h2 id="semana-titulo" className="mb-3 text-sm font-semibold">Esta semana</h2>
          <TaskList settings={settings} tasks={weeklyTasks} categories={categories} planning={{ list: "week" }} />
        </section>
      </div>
    </>
  );
}
