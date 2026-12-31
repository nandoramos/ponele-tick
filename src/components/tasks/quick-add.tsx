"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { createTaskAction, type TaskActionState } from "@/lib/tasks/actions";
import type { Planning } from "@/lib/tasks/input";
import { Button } from "@/components/ui/button";

export function QuickAdd({ planning, categoryId }: { planning: Planning; categoryId?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [state, submit, pending] = useActionState(async (previous: TaskActionState, form: FormData) => {
    try {
    const result = await createTaskAction(true, previous, form);
    if (result.createdId) setName("");
    return result;
    }catch{return {error:"No pudimos confirmar el guardado. Revisá la conexión y consultá la lista antes de reintentar."};}
  }, {});
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring">
      <Plus size={18} aria-hidden="true" /> Agregar tarea
    </button>
  );
  return (
    <div className="space-y-1 px-2 py-2">
      <form action={submit} className="flex items-center gap-1.5">
        <input type="hidden" name="planning" value={"date" in planning ? "date" : planning.list} />
        {"date" in planning && <input type="hidden" name="date" value={planning.date} />}
        {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
        <input aria-label="Nombre de la tarea" name="title" required maxLength={250} autoFocus value={name} onChange={event => setName(event.target.value)} className="min-h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-primary sm:text-sm" placeholder="Nombre de la tarea" />
        <Button type="submit" className="min-h-10 px-3" disabled={pending || !name.trim()} aria-label="Guardar tarea"><Plus size={19} aria-hidden="true" /></Button>
        <button type="button" aria-label="Cancelar captura" disabled={pending} onClick={() => { setOpen(false); setName(""); }} className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary"><X size={18} aria-hidden="true" /></button>
      </form>
      {state.error && <p role="alert" className="px-1 text-xs text-destructive">{state.error}</p>}
      {state.createdId && !state.error && <p role="status" className="sr-only">Tarea guardada.</p>}
    </div>
  );
}
