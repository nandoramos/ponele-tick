import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { TaskForm } from "@/components/tasks/task-form";
import { ViewHeading } from "@/components/navigation/view";
import { defaultTaskSettings, isDate, isFlexibleList, localDate, planningPath, type Planning } from "@/lib/tasks/input";

export const metadata = { title: "Agregar | Ponele Tick" };

export default async function AddPage({ searchParams }: { searchParams: Promise<{ fecha?: string; lista?: string; categoria?: string }> }) {
  await requireAuthenticatedUser();
  const query = await searchParams;
  const repo = process.env.DATABASE_URL ? await getMyRepository() : null;
  const [settings, categories] = repo ? await Promise.all([repo.getPreferences(), repo.listCategories()]) : [undefined, []];
  const defaults = settings ?? defaultTaskSettings;
  const today = localDate(settings?.timezone ?? undefined);
  const planning: Planning = isDate(query.fecha) ? { date: query.fecha } : { list: isFlexibleList(query.lista) ? query.lista : defaults.defaultList };
  const initialCategory = categories.find(category => category.id === query.categoria)?.id;
  return (
    <>
      <ViewHeading title="Agregar" />
      <TaskForm defaultSnooze={settings?.snoozeMinutes??60} defaults={{ defaultList: defaults.defaultList, defaultPriority: defaults.defaultPriority }} initialPlanning={planning} categories={categories} initialCategory={initialCategory} today={today} cancelHref={planningPath(planning, today)} />
    </>
  );
}
