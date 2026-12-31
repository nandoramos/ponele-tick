import { notFound } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { isCategoryId, localDate, localDateTime, validTimezone, planningPath, defaultTaskSettings, type Planning } from "@/lib/tasks/input";
import { recurrenceSummary } from "@/lib/recurrence/rules";
import { TaskDetail } from "@/components/tasks/task-detail";

export const metadata = { title: "Tarea | Ponele Tick" };
export const dynamic = "force-dynamic";

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuthenticatedUser();
  const { id } = await params;
  if (!isCategoryId(id) || !process.env.DATABASE_URL) notFound();
  const repo = await getMyRepository();
  const task = await repo.getActiveItem(id);
  if (!task) notFound();
  const [settings, categories] = await Promise.all([repo.getPreferences(), repo.listCategories()]);
  const planning: Planning = task.scheduledDate ? { date: task.scheduledDate } : { list: task.flexibleList ?? "week" };
  const timezone = validTimezone(settings?.timezone);
  const today = localDate(timezone);
  const { title, notes, priority, scheduledTime, categoryId, hasCheckbox, isEvent, completedAt } = task;
  const series=task.seriesId ? await repo.getSeries(task.seriesId,task.occurrenceDate??undefined) : undefined;
  return <TaskDetail key={id} defaultSnooze={settings?.snoozeMinutes??60} recurringRule={series?.rule} seriesStart={series?.startDate} recurringSummary={series?recurrenceSummary(series.rule):undefined} canComplete={!task.seriesId || !!task.scheduledDate && task.scheduledDate<=today} task={{id, title, notes,reminders:task.reminders, priority, scheduledTime, categoryId, hasCheckbox, isEvent, completed: !!completedAt && hasCheckbox, completedLocal: completedAt ? localDateTime(completedAt, timezone) : undefined}}
    planning={planning} categories={categories.map(({id,name,color}) => ({id,name,color}))} defaults={settings ? {defaultList: settings.defaultList, defaultPriority: settings.defaultPriority} : defaultTaskSettings} today={today}
    fallback={planningPath(planning, today)} formattedCompletion={completedAt ? new Intl.DateTimeFormat("es-UY", {dateStyle:"medium",timeStyle:"short",timeZone:timezone}).format(completedAt) : undefined} />;
}
