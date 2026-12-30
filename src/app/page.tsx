import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-6 py-12">
      <div className="mb-8 grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Check size={32} strokeWidth={3} aria-hidden="true" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Ponele Tick</h1>
      <p className="mt-3 text-lg text-muted-foreground">Tu día, tus planes, tus ticks.</p>
      <section className="mt-10 rounded-md border bg-card p-5" aria-label="Estado del proyecto">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          Base del proyecto
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Estamos preparando tu espacio de tareas. El acceso con Google y las listas se incorporarán en las próximas etapas.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <a href="https://github.com/nandoramos/ponele-tick/issues/24" target="_blank" rel="noreferrer">
            Ver avance del proyecto <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </Button>
      </section>
    </main>
  );
}
