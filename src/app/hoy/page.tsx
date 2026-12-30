import { LogOut } from "lucide-react";
import { signOut } from "@/auth";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function Hoy() {
  const user = await requireAuthenticatedUser();
  // Local auth-only smoke tests can run without a database; deployed apps provision one.
  if (process.env.DATABASE_URL) await getMyRepository();

  async function logout() {
    "use server";
    await requireAuthenticatedUser();
    await signOut({ redirectTo: "/" });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Ponele Tick</p>
          <h1 className="mt-1 text-3xl font-bold">Hoy</h1>
          <p className="mt-2 text-sm text-muted-foreground">{user.name ?? user.email ?? "Mi cuenta"}</p>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline"><LogOut size={16} aria-hidden="true" /> Cerrar sesión</Button>
        </form>
      </header>
      <section className="mt-8 rounded-md border bg-card p-6">
        <h2 className="font-semibold">Tu espacio personal</h2>
        <p className="mt-2 text-sm text-muted-foreground">Las listas de tareas estarán disponibles en las siguientes etapas.</p>
      </section>
    </main>
  );
}
