import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { Brand, DesktopNavigation, MobileNavigation } from "@/components/navigation/workspace-navigation";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireAuthenticatedUser();
  // The account is initialized in the authenticated workspace when Neon is configured.
  if (process.env.DATABASE_URL) await getMyRepository();

  const account = user.name ?? user.email ?? "Mi cuenta";
  const initial = account.trim().slice(0, 1).toLocaleUpperCase("es") || "?";

  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:p-3 focus:text-primary-foreground">Ir al contenido</a>
      <DesktopNavigation account={account} accountInitial={initial} />
      <header className="flex items-center border-b border-border bg-navigation px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 md:hidden">
        <Brand />
      </header>
      <main id="contenido" className="min-w-0 px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 md:ml-60 md:px-8 md:py-9">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
      <MobileNavigation />
    </>
  );
}
