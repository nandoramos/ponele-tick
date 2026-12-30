import { Check } from "lucide-react";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { isAuthConfigured, signIn } from "@/auth";
import { getAuthenticatedUser } from "@/lib/auth-session";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getAuthenticatedUser()) redirect("/hoy");
  const configured = isAuthConfigured();
  const { error } = await searchParams;

  async function login() {
    "use server";
    if (!isAuthConfigured()) return;
    try {
      await signIn("google", { redirectTo: "/hoy" });
    } catch (error) {
      if (error instanceof AuthError) redirect("/?error=login");
      throw error;
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8 grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Check size={32} strokeWidth={3} aria-hidden="true" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Ponele Tick</h1>
      <p className="mt-3 text-lg text-muted-foreground">Tu día, tus planes, tus ticks.</p>
      <section className="mt-10 rounded-md border bg-card p-6" aria-label="Iniciar sesión">
        <h2 className="text-lg font-semibold">Ingresá a tu cuenta</h2>
        <p className="mt-2 text-sm text-muted-foreground">Usá tu cuenta de Google para acceder a tus tareas desde cualquier dispositivo.</p>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">No pudimos iniciar sesión. Volvé a intentarlo.</p>}
        <form action={login} className="mt-5">
          <Button type="submit" disabled={!configured} className="w-full">Continuar con Google</Button>
        </form>
        {!configured && <p role="status" className="mt-3 text-sm text-muted-foreground">Estamos preparando el acceso con Google.</p>}
      </section>
    </main>
  );
}
