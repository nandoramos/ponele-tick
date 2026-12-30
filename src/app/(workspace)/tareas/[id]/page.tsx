import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { formatDay, isCategoryId, localDate, planningLabels, planningPath, type Planning } from "@/lib/tasks/input";

export const metadata = { title: "Tarea | Ponele Tick" };

export default async function TaskDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAuthenticatedUser();
  const { id } = await params;
  if (!isCategoryId(id) || !process.env.DATABASE_URL) notFound();
  const repo = await getMyRepository();
  const task = await repo.getActiveItem(id);
  if (!task) notFound();
  const [settings, categories] = await Promise.all([repo.getPreferences(), repo.listCategories()]);
  const planning: Planning = task.scheduledDate ? { date: task.scheduledDate } : { list: task.flexibleList ?? "week" };
  const category = categories.find(c => c.id === task.categoryId);
  const timezone = settings?.timezone ?? "America/Montevideo";
  const priorityLabel = { high: "Alta", medium: "Media", low: "Baja" }[task.priority];
  return (
    <div className="max-w-2xl">
      <Link href={planningPath(planning, localDate(timezone))} className="mb-5 inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={18} aria-hidden="true" /> Volver</Link>
      <h1 className="mb-4 break-words text-2xl font-bold">{task.title}</h1>
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
        {task.isEvent && <p className="flex items-center gap-2 text-sm"><CalendarDays size={18} aria-hidden="true" /> Evento</p>}
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Planificación</dt><dd className="capitalize">{"date" in planning ? formatDay(planning.date) : planningLabels[planning.list]}</dd></div>
          {task.scheduledTime && <div><dt className="text-muted-foreground">Hora</dt><dd>{task.scheduledTime.slice(0,5)}</dd></div>}
          <div><dt className="text-muted-foreground">Categoría</dt><dd>{category?.name ?? "Sin categoría"}</dd></div>
          <div><dt className="text-muted-foreground">Prioridad</dt><dd>{priorityLabel}</dd></div>
          {task.hasCheckbox && <div><dt className="text-muted-foreground">Estado</dt><dd>{task.completedAt ? "Completada" : "Pendiente"}</dd></div>}
          {task.hasCheckbox && task.completedAt && <div><dt className="text-muted-foreground">Completada el</dt><dd>{new Intl.DateTimeFormat("es-UY", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(task.completedAt)}</dd></div>}
        </dl>
        {task.notes && <div className="border-t border-border pt-3"><h2 className="mb-1 text-sm font-medium">Notas</h2><p className="whitespace-pre-wrap break-words text-sm">{task.notes}</p></div>}
      </section>
    </div>
  );
}
