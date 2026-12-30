import { ListTodo } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { EmptyView, ViewHeading } from "@/components/navigation/view";

export default async function Hoy() {
  await requireAuthenticatedUser();
  return (
    <>
      <ViewHeading title="Hoy" />
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="hoy-titulo">
          <h2 id="hoy-titulo" className="mb-3 text-sm font-semibold">Tareas de hoy</h2>
          <EmptyView icon={ListTodo} title="Tus tareas del día aparecerán acá" />
        </section>
        <section aria-labelledby="semana-titulo">
          <h2 id="semana-titulo" className="mb-3 text-sm font-semibold">Esta semana</h2>
          <EmptyView icon={ListTodo} title="Tus pendientes de la semana aparecerán acá" />
        </section>
      </div>
    </>
  );
}
