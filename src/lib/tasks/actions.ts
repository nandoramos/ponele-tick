"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { defaultTaskSettings, isCategoryId, localDate, parseTaskInput, planningPath } from "./input";

export type TaskActionState = { error?: string; createdId?: string };

export async function createTaskAction(quick: boolean, _previous: TaskActionState, form: FormData): Promise<TaskActionState> {
  await requireAuthenticatedUser();
  if (!process.env.DATABASE_URL) return { error: "La base de datos aún no está configurada." };
  let createdId: string;
  let destination: string;
  try {
    const repo = await getMyRepository();
    const settings = await repo.getPreferences();
    const parsed = parseTaskInput(form, settings ?? defaultTaskSettings, quick);
    if (!parsed.ok) return { error: parsed.error };
    if (parsed.task.categoryId) {
      const categories = await repo.listCategories();
      if (!categories.some(category => category.id === parsed.task.categoryId)) return { error: "Esa categoría no está disponible." };
    }
    const item = await repo.createItem(parsed.task);
    createdId = item.id;
    destination = planningPath(parsed.planning, localDate(settings?.timezone ?? undefined));
  } catch {
    return { error: "No pudimos guardar la tarea. Volvé a intentarlo." };
  }
  for (const path of ["/hoy", "/este-mes", "/algun-dia", "/calendario", "/semana", "/categorias"]) revalidatePath(path);
  if (!quick) redirect(destination);
  return { createdId };
}


export async function setTaskCompletionAction(id: string, completed: boolean): Promise<{ error?: string }> {
  await requireAuthenticatedUser();
  if (!isCategoryId(id) || typeof completed !== "boolean") return { error: "Tarea inválida." };
  if (!process.env.DATABASE_URL) return { error: "La base de datos aún no está configurada." };
  try {
    const repo = await getMyRepository();
    const item = await repo.setItemCompleted(id, completed);
    if (!item) return { error: "Esa tarea no está disponible." };
  } catch {
    return { error: "No pudimos actualizar la tarea. Volvé a intentarlo." };
  }
  for (const path of ["/hoy", "/este-mes", "/algun-dia", "/calendario", "/semana", "/categorias", "/busqueda", "/tareas/" + id]) revalidatePath(path);
  return {};
}
