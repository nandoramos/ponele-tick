import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { TaskList } from "@/components/tasks/task-list";
import { MidnightRefresh } from "@/components/tasks/midnight-refresh";
import { formatDay, isDate, localDate, validTimezone } from "@/lib/tasks/input";
import { navigationDayLabel, relativeDayLabel, shiftDate } from "@/lib/tasks/dates";

const arrowClass = "grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";

function adjacentDay(date: string, direction: -1 | 1) {
  try { return shiftDate(date, direction); } catch { return null; }
}

export default async function Hoy({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  await requireAuthenticatedUser();
  const repo = process.env.DATABASE_URL ? await getMyRepository() : null;
  const settings = repo ? await repo.getPreferences() : undefined;
  const timezone = validTimezone(settings?.timezone);
  const today = localDate(timezone);
  const tomorrow = shiftDate(today, 1);
  const query = await searchParams;
  const selected = isDate(query.fecha) ? query.fecha : tomorrow;
  const previous = adjacentDay(selected, -1);
  const next = adjacentDay(selected, 1);
  // Canonical default follows the local day; an explicitly selected date is stable across refreshes.
  const dayHref = (date: string) => date === tomorrow ? "/hoy" : "/hoy?fecha=" + date;
  // Query only the two visible dates, even when the selected day is far in the past or future.
  // Avoid materializing all recurrence occurrences in between.
  const [dailyTasks, selectedTasks, weeklyTasks, categories] = repo ? await Promise.all([
    repo.listActiveItems({ date: today }),
    selected === today ? Promise.resolve([]) : repo.listActiveItems({ date: selected }),
    repo.listActiveItems({ list: "week" }),
    repo.listCategories(),
  ]) : [[], [], [], []];

  return (
    <>
      <MidnightRefresh day={today} timezone={timezone} />
      <ViewHeading title="Hoy"><span className="capitalize">{formatDay(today)}</span></ViewHeading>
      <div className="grid gap-6">
        <section aria-labelledby="hoy-titulo">
          <h2 id="hoy-titulo" className="mb-3 text-sm font-semibold">Tareas de hoy</h2>
          <TaskList key={today} settings={settings} tasks={dailyTasks} categories={categories} planning={{ date: today }} />
        </section>
        <section aria-labelledby="dia-titulo">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="dia-titulo" className="text-sm font-semibold">{relativeDayLabel(today, selected)}</h2>
            <nav aria-label="Navegar por días" className="flex shrink-0 items-center gap-1">
              {previous ? <Link prefetch={false} scroll={false} href={dayHref(previous)} aria-label="Día anterior" className={arrowClass}><ChevronLeft size={18} aria-hidden="true" /></Link> : <span className={arrowClass+" opacity-40"} aria-hidden="true"><ChevronLeft size={18} /></span>}
              <time dateTime={selected} title={formatDay(selected)} className="min-w-20 px-1 text-center text-xs font-medium text-muted-foreground">{navigationDayLabel(today, selected)}</time>
              {next ? <Link prefetch={false} scroll={false} href={dayHref(next)} aria-label="Día siguiente" className={arrowClass}><ChevronRight size={18} aria-hidden="true" /></Link> : <span className={arrowClass+" opacity-40"} aria-hidden="true"><ChevronRight size={18} /></span>}
            </nav>
          </div>
          {selected === today ? (
            <p className="rounded-xl border border-border bg-card px-3 py-4 text-sm text-muted-foreground">Las tareas de hoy ya están en el bloque de arriba.</p>
          ) : (
            <TaskList key={selected} settings={settings} tasks={selectedTasks} categories={categories} planning={{ date: selected }} />
          )}
        </section>
        <section aria-labelledby="semana-titulo">
          <h2 id="semana-titulo" className="mb-3 text-sm font-semibold">Esta semana</h2>
          <TaskList settings={settings} tasks={weeklyTasks} categories={categories} planning={{ list: "week" }} />
        </section>
      </div>
    </>
  );
}
