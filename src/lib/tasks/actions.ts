"use server";

import { isSeriesScope, type SeriesScope } from "@/lib/recurrence/series";
import { parseRecurrence } from "@/lib/recurrence/rules";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { defaultTaskSettings, isCategoryId, localDate, parseTaskInput, planningPath, localDateTime, parseLocalDateTime, validTimezone, planningFromKey } from "./input";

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
    const recurrence = parseRecurrence(form, parsed.task.scheduledDate ?? "");
    if (!recurrence.ok) return { error: recurrence.error };
    const item = recurrence.rule ? await repo.createRecurringItem(parsed.task, recurrence.rule) : await repo.createItem(parsed.task);
    createdId = item.id;
    destination = planningPath(parsed.planning, localDate(settings?.timezone ?? undefined));
  } catch {
    return { error: "No pudimos guardar la tarea. Volvé a intentarlo." };
  }
  for (const path of ["/hoy", "/este-mes", "/algun-dia", "/calendario", "/semana", "/categorias"]) revalidatePath(path);
  revalidatePath("/categorias/[id]", "page");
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
  revalidatePath("/categorias/[id]", "page");
  return {};
}

function refreshTaskViews(id?: string) {
  for (const path of ["/hoy", "/este-mes", "/algun-dia", "/calendario", "/semana", "/categorias", "/busqueda", "/papelera", "/archivo"]) revalidatePath(path);
  revalidatePath("/categorias/[id]", "page");
  if (id) revalidatePath("/tareas/" + id);
}

export async function updateTaskAction(id: string, _previous: TaskActionState, form: FormData): Promise<TaskActionState> {
  await requireAuthenticatedUser();
  if (!isCategoryId(id) || !process.env.DATABASE_URL) return { error: "Tarea no disponible." };
  try {
    const repo = await getMyRepository();
    const current = await repo.getActiveItem(id);
    if (!current) return { error: "Tarea no disponible." };
    const settings = await repo.getPreferences();
    const parsed = parseTaskInput(form, settings ?? defaultTaskSettings, false);
    if (!parsed.ok) return { error: parsed.error };
    if (parsed.task.categoryId && !(await repo.listCategories()).some(c => c.id === parsed.task.categoryId)) return { error: "Esa categoría no está disponible." };
    const scope=form.get("scope")??"single";
    if(!isSeriesScope(scope))return {error:"Alcance inválido."};
    if(!current.seriesId&&scope!=="single")return {error:"Esta tarea no es recurrente."};
    const series=current.seriesId?await repo.getSeries(current.seriesId):undefined;
    const rule=scope!=="single"?parseRecurrence(form,scope==="all"?series?.startDate??"":current.occurrenceDate??""):{ok:true as const,rule:null};
    if(!rule.ok)return {error:rule.error};
    let completion: Date | undefined;
    const raw = form.get("completedAt");
    if (current.completedAt && parsed.task.hasCheckbox && typeof raw === "string") {
      const timezone = validTimezone(settings?.timezone);
      if (raw !== localDateTime(current.completedAt, timezone)) {
        const corrected = parseLocalDateTime(raw, timezone);
        if (!corrected || corrected.getTime() > Date.now()) return { error: "Ingresá una fecha y hora de finalización válida, no futura." };
        completion = corrected;
      }
    }
    if (!(await repo.updateItem(id, parsed.task, completion, scope, rule.rule??undefined))) return { error: "No pudimos aplicar el cambio. Si editaste el patrón, el día elegido debe coincidir con la repetición." };
  } catch { return { error: "No pudimos guardar los cambios." }; }
  refreshTaskViews(id);
  return { createdId: id };
}

export async function duplicateTaskAction(id: string): Promise<TaskActionState> {
  await requireAuthenticatedUser();
  if (!isCategoryId(id) || !process.env.DATABASE_URL) return { error: "Tarea no disponible." };
  try {
    const repo = await getMyRepository();
    const task = await repo.duplicateItem(id);
    if (!task) return { error: "Tarea no disponible." };
    refreshTaskViews();
    return { createdId: task.id };
  } catch { return { error: "No pudimos duplicar la tarea." }; }
}

export async function trashTaskAction(id: string, scope:SeriesScope="single"): Promise<TaskActionState> {
  await requireAuthenticatedUser();
  if (!isCategoryId(id) || !process.env.DATABASE_URL) return { error: "Tarea no disponible." };
  try {
    const repo = await getMyRepository();
    if(!isSeriesScope(scope))return {error:"Alcance inválido."};
    if (!(await repo.trashItem(id,scope))) return { error: "Tarea no disponible." };
    refreshTaskViews();
  } catch { return { error: "No pudimos enviar la tarea a la papelera." }; }
  return {};
}

export async function setListSortAction(key: string, mode: "manual" | "priority"): Promise<{error?: string}> {
  await requireAuthenticatedUser();
  const plan = planningFromKey(key);
  if (!plan || (mode !== "manual" && mode !== "priority") || !process.env.DATABASE_URL) return {error:"Orden inválido."};
  try { const repo = await getMyRepository(); await repo.setListSortMode(plan, mode); }
  catch { return {error:"No pudimos guardar el orden."}; }
  refreshTaskViews();
  return {};
}

export async function moveTaskAction(id: string, key: string, targetId?: string, after = false): Promise<{error?: string}> {
  await requireAuthenticatedUser();
  const plan = planningFromKey(key);
  if (!plan || !isCategoryId(id) || (targetId !== undefined && !isCategoryId(targetId)) || typeof after !== "boolean" || !process.env.DATABASE_URL) return {error:"Movimiento inválido."};
  try {
    const repo = await getMyRepository();
    if (!(await repo.moveItem(id, plan, targetId, after))) return {error:"No se puede mover a ese grupo."};
  } catch { return {error:"No pudimos mover la tarea."}; }
  refreshTaskViews(id);
  return {};
}


export async function archiveTaskAction(id:string,wholeSeries:boolean):Promise<TaskActionState>{
 await requireAuthenticatedUser();
 if(!isCategoryId(id)||typeof wholeSeries!=="boolean"||!process.env.DATABASE_URL)return {error:"Tarea no disponible."};
 try{const repo=await getMyRepository();if(!await repo.archiveItem(id,wholeSeries))return {error:"Tarea no disponible."};}
 catch{return {error:"No pudimos archivar la tarea."};}
 refreshTaskViews();
 return {};
}

export async function restoreArchiveAction(id:string,series:boolean):Promise<TaskActionState>{
 await requireAuthenticatedUser();
 if(!isCategoryId(id)||typeof series!=="boolean"||!process.env.DATABASE_URL)return {error:"Elemento no disponible."};
 try{const repo=await getMyRepository();if(!await (series?repo.restoreArchivedSeries(id):repo.restoreArchivedItem(id)))return {error:"No pudimos restaurar el elemento. Si pertenece a una serie archivada, restaurá primero la serie."};}
 catch{return {error:"No pudimos restaurar el elemento."};}
 refreshTaskViews();
 return {};
}


export async function restoreTrashAction(id:string):Promise<TaskActionState>{
 await requireAuthenticatedUser();
 if(!isCategoryId(id)||!process.env.DATABASE_URL)return {error:"Elemento no disponible."};
 try{const repo=await getMyRepository();if(!await repo.restoreTrashedItem(id))return {error:"No pudimos recuperar el elemento. Puede pertenecer a una serie eliminada definitivamente."};}
 catch{return {error:"No pudimos recuperar el elemento."};}
 refreshTaskViews();return {};
}
export async function purgeTrashAction(id:string|null,confirmed:boolean):Promise<TaskActionState>{
 await requireAuthenticatedUser();
 if(confirmed!==true||(id!==null&&!isCategoryId(id))||!process.env.DATABASE_URL)return {error:"Confirmación inválida."};
 try{const repo=await getMyRepository();if(!await repo.purgeTrash(id??undefined))return {error:"Elemento no disponible."};}
 catch{return {error:"No pudimos eliminar definitivamente."};}
 refreshTaskViews();return {};
}
