import { CalendarDays, CalendarRange, CalendarClock, CircleEllipsis, FolderOpen, Layers, Search, Settings, Archive, Trash2, Sun, Plus } from "lucide-react";

export const primaryDestinations = [
  { href: "/hoy", label: "Hoy", icon: Sun },
  { href: "/semana", label: "Semana", icon: CalendarRange },
  { href: "/calendario", label: "Calendario", icon: CalendarDays },
] as const;

export const planningDestinations = [
  { href: "/este-mes", label: "Este mes", icon: CalendarClock },
  { href: "/algun-dia", label: "Algún día", icon: Layers },
] as const;

export const secondaryDestinations = [
  ...planningDestinations,
  { href: "/categorias", label: "Categorías", icon: FolderOpen },
  { href: "/busqueda", label: "Búsqueda", icon: Search },
  { href: "/archivo", label: "Archivo", icon: Archive },
  { href: "/papelera", label: "Papelera", icon: Trash2 },
  { href: "/configuracion", label: "Configuración", icon: Settings },
] as const;

export const addDestination = { href: "/agregar", label: "Agregar", icon: Plus } as const;
export const moreDestination = { href: "/mas", label: "Más", icon: CircleEllipsis } as const;
export const mobileDestinations = [primaryDestinations[0], primaryDestinations[1], addDestination, primaryDestinations[2], moreDestination] as const;

export type Destination = typeof primaryDestinations[number] | typeof secondaryDestinations[number] | typeof addDestination | typeof moreDestination;

export function isActiveDestination(pathname: string, href: string) {
  const matches = (path: string) => pathname === path || pathname.startsWith(path + "/");
  if (href === "/mas") return matches(href) || secondaryDestinations.some(destination => matches(destination.href));
  return matches(href);
}
