"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDestination, isActiveDestination, mobileDestinations, primaryDestinations, secondaryDestinations, type Destination } from "./destinations";

function NavItem({ destination, mobile = false }: { destination: Destination; mobile?: boolean }) {
  const pathname = usePathname();
  const active = isActiveDestination(pathname, destination.href);
  const Icon = destination.icon;
  const add = destination.href === "/agregar";

  return (
    <Link
      href={destination.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-w-0 items-center font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        mobile
          ? "min-h-14 flex-col justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px]"
          : "min-h-10 gap-3 rounded-lg px-3 py-2 text-sm",
        active ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
        add && !mobile && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
      )}
    >
      <span className={cn("grid shrink-0 place-items-center", add && mobile && "size-8 rounded-full bg-primary text-primary-foreground")}>
        <Icon size={mobile ? 21 : 19} strokeWidth={active || add ? 2.4 : 1.8} aria-hidden="true" />
      </span>
      <span className="truncate">{destination.label}</span>
    </Link>
  );
}

export function Brand() {
  return (
    <Link href="/hoy" className="flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-ring" aria-label="Ponele Tick, ir a Hoy">
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground">
        <Check size={21} strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="text-[17px] font-bold tracking-tight">Ponele Tick</span>
    </Link>
  );
}

export function DesktopNavigation({ account, accountInitial }: { account: string; accountInitial: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-navigation px-4 pb-4 pt-6 md:flex">
      <div className="px-2 pb-7"><Brand /></div>
      <nav aria-label="Navegación de escritorio" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        <div className="mb-4"><NavItem destination={addDestination} /></div>
        {primaryDestinations.map(destination => <NavItem key={destination.href} destination={destination} />)}
        <div className="my-3 border-t border-border" />
        {secondaryDestinations.map(destination => <NavItem key={destination.href} destination={destination} />)}
      </nav>
      <Link href="/configuracion" className="mt-4 flex min-w-0 items-center gap-3 rounded-lg border-t border-border px-2 pt-4 text-sm hover:text-primary">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-semibold text-primary" aria-hidden="true">{accountInitial}</span>
        <span className="min-w-0 truncate">{account}</span>
      </Link>
    </aside>
  );
}

export function MobileNavigation() {
  return (
    <nav aria-label="Navegación inferior" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-navigation px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {mobileDestinations.map(destination => <NavItem key={destination.href} destination={destination} mobile />)}
      </div>
    </nav>
  );
}
