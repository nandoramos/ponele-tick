import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, LogOut } from "lucide-react";
import { signOut } from "@/auth";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { Button } from "@/components/ui/button";
import { addDestination, moreDestination, primaryDestinations, secondaryDestinations } from "@/components/navigation/destinations";
import { EmptyView, ViewHeading } from "@/components/navigation/view";

const destinations = [...primaryDestinations.slice(1), ...secondaryDestinations, addDestination, moreDestination];

const messages: Record<string, string> = {
  "/semana": "La planificación semanal estará disponible próximamente.",
  "/calendario": "El calendario mensual estará disponible próximamente.",
  "/este-mes": "Las tareas planificadas para este mes aparecerán acá.",
  "/algun-dia": "Las tareas que quieras hacer algún día aparecerán acá.",
  "/categorias": "La administración de categorías estará disponible próximamente.",
  "/busqueda": "La búsqueda y los filtros estarán disponibles próximamente.",
  "/papelera": "Los elementos eliminados aparecerán acá.",
  "/agregar": "La creación rápida y el formulario completo estarán disponibles en el próximo ticket.",
};

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const destination = destinations.find(item => item.href === "/" + section);
  return { title: destination ? destination.label + " | Ponele Tick" : "Ponele Tick" };
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const user = await requireAuthenticatedUser();
  const { section } = await params;
  const destination = destinations.find(item => item.href === "/" + section);
  if (!destination) notFound();

  if (destination.href === "/mas") {
    return (
      <>
        <ViewHeading title="Más" />
        <nav aria-label="Más opciones" className="overflow-hidden rounded-xl border border-border bg-card">
          {secondaryDestinations.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-13 items-center gap-3 border-b border-border px-4 py-3 text-sm font-medium transition-colors last:border-0 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none">
              <Icon size={20} strokeWidth={1.8} className="text-primary" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight size={17} className="text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </>
    );
  }

  if (destination.href === "/configuracion") {
    async function logout() {
      "use server";
      await requireAuthenticatedUser();
      await signOut({ redirectTo: "/" });
    }
    return (
      <>
        <ViewHeading title="Configuración" />
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Cuenta">
          <h2 className="mb-3 text-sm font-semibold">Cuenta</h2>
          <p className="break-words text-sm font-medium">{user.name ?? "Mi cuenta"}</p>
          {user.email && <p className="mt-1 break-words text-sm text-muted-foreground">{user.email}</p>}
          <form action={logout} className="mt-5">
            <Button type="submit" variant="outline"><LogOut size={16} aria-hidden="true" /> Cerrar sesión</Button>
          </form>
        </section>
      </>
    );
  }

  return (
    <>
      <ViewHeading title={destination.label} />
      <EmptyView icon={destination.icon} title={messages[destination.href] ?? "Próximamente"} />
    </>
  );
}
