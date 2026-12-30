import type { CreateItem } from "@/db/repository";

export const planningLabels = { week: "Esta semana", month: "Este mes", someday: "Algún día" } as const;
export type FlexibleList = keyof typeof planningLabels;
export type Priority = "high" | "medium" | "low";
export type Planning = { date: string } | { list: FlexibleList };
export type TaskDefaults = { defaultList: FlexibleList; defaultPriority: Priority };
export const defaultTaskSettings: TaskDefaults = { defaultList: "week", defaultPriority: "medium" };

export function isFlexibleList(value: unknown): value is FlexibleList {
  return value === "week" || value === "month" || value === "someday";
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isCategoryId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function localDate(timezone = "America/Montevideo", now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
  } catch {
    return localDate("America/Montevideo", now);
  }
}

export function formatDay(date: string) {
  return new Intl.DateTimeFormat("es-UY", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));
}

export function planningPath(planning: Planning, today: string) {
  if ("date" in planning) return planning.date === today ? "/hoy" : "/calendario?fecha=" + planning.date;
  return planning.list === "month" ? "/este-mes" : planning.list === "someday" ? "/algun-dia" : "/hoy";
}

type Parsed = { ok: true; task: CreateItem; planning: Planning } | { ok: false; error: string };

export function parseTaskInput(form: FormData, defaults: TaskDefaults, quick: boolean): Parsed {
  const value = (name: string) => {
    const entry = form.get(name);
    return typeof entry === "string" ? entry.trim() : "";
  };
  const title = value("title");
  if (!title) return { ok: false, error: "Escribí un nombre para la tarea." };
  if (title.length > 250) return { ok: false, error: "El nombre puede tener hasta 250 caracteres." };

  const plan = value("planning") || defaults.defaultList;
  let planning: Planning;
  if (plan === "date") {
    const date = value("date");
    if (!isDate(date)) return { ok: false, error: "Elegí una fecha válida." };
    planning = { date };
  } else if (isFlexibleList(plan)) {
    planning = { list: plan };
  } else return { ok: false, error: "Elegí una planificación válida." };

  const priority = value("priority") || defaults.defaultPriority;
  if (priority !== "high" && priority !== "medium" && priority !== "low") return { ok: false, error: "Elegí una prioridad válida." };
  const categoryId = value("categoryId");
  if (categoryId && !isCategoryId(categoryId)) return { ok: false, error: "Elegí una categoría válida." };
  const time = value("time");
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { ok: false, error: "Ingresá una hora válida." };
  const notes = value("notes");
  if (notes.length > 10000) return { ok: false, error: "Las notas pueden tener hasta 10.000 caracteres." };
  const task: CreateItem = {
    title, priority, categoryId: categoryId || null,
    notes: notes || null,
    scheduledTime: time || null,
    hasCheckbox: quick || form.get("checkboxConfigured") !== "1" || form.get("hasCheckbox") === "on",
    isEvent: !quick && form.get("isEvent") === "on",
    ...("date" in planning ? { scheduledDate: planning.date } : { flexibleList: planning.list }),
  };
  return { ok: true, task, planning };
}
