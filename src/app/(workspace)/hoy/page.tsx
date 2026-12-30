import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { TaskList } from "@/components/tasks/task-list";
import { MidnightRefresh } from "@/components/tasks/midnight-refresh";
import { formatDay, localDate, validTimezone } from "@/lib/tasks/input";

export default async function Hoy() {
  await requireAuthenticatedUser();
  const repo = process.env.DATABASE_URL ? await getMyRepository() : null;
  const settings = repo ? await repo.getPreferences() : undefined;
  const timezone = validTimezone(settings?.timezone);
  const today = localDate(timezone);
  const [dailyTasks, weeklyTasks, categories] = repo ? await Promise.all([
    repo.listActiveItems({ date: today }), repo.listActiveItems({ list: "week" }), repo.listCategories(),
  ]) : [[], [], []];
  return (
    <>
      <MidnightRefresh day={today} timezone={timezone} />
      <ViewHeading title="Hoy"><span className="capitalize">{formatDay(today)}</span></ViewHeading>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="hoy-titulo">
          <h2 id="hoy-titulo" className="mb-3 text-sm font-semibold">Tareas de hoy</h2>
          <TaskList settings={settings} tasks={dailyTasks} categories={categories} planning={{ date: today }} />
        </section>
        <section aria-labelledby="semana-titulo">
          <h2 id="semana-titulo" className="mb-3 text-sm font-semibold">Esta semana</h2>
          <TaskList settings={settings} tasks={weeklyTasks} categories={categories} planning={{ list: "week" }} />
        </section>
      </div>
    </>
  );
}
