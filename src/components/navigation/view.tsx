import type { LucideIcon } from "lucide-react";

export function ViewHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </header>
  );
}

export function EmptyView({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/40 px-5 py-6 text-center">
      <Icon className="mb-2 text-primary/75" size={25} strokeWidth={1.7} aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {children && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}
