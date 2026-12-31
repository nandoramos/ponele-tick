import Link from "next/link";
import { Search } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { SearchResults } from "@/components/tasks/search-results";
import { Button } from "@/components/ui/button";
import { localDate,planningLabels, type Planning } from "@/lib/tasks/input";
import { parseSearchFilters } from "@/lib/tasks/search";
import { toTaskRow } from "@/lib/tasks/rows";
import { dayLabel } from "@/lib/tasks/dates";

export const metadata={title:"Búsqueda | Ponele Tick"};
const fieldClass="min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:border-primary sm:text-sm";
export default async function SearchPage({searchParams}:{searchParams:Promise<Record<string,unknown>>}){
 await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const filters=parseSearchFilters(await searchParams);
 const [tasks,categories,settings]=repo?await Promise.all([repo.searchItems(filters),repo.listCategories(),repo.getPreferences()]):[[],[],undefined];
 const today=localDate(settings?.timezone??undefined);
 const categoryMap=new Map(categories.map(c=>[c.id,c.name]));
 const rows=tasks.map(task=>{
  const plan:Planning=task.scheduledDate?{date:task.scheduledDate}:{list:task.flexibleList??"week"};
  const name=task.categoryId?categoryMap.get(task.categoryId)??"Sin categoría":"Sin categoría";
  return {...toTaskRow(task,today),plan,context: name+" · "+("date" in plan?dayLabel(plan.date)+" "+plan.date.slice(0,4):planningLabels[plan.list])};
 });
 return <>
  <ViewHeading title="Búsqueda"/>
  <form method="get" className="mb-5 space-y-3 rounded-xl border border-border bg-card p-3">
   <label htmlFor="search-q" className="sr-only">Buscar en nombre y notas</label>
   <div className="relative"><Search size={18} className="absolute left-3 top-3.5 text-muted-foreground"/><input className={fieldClass+" pl-10"} id="search-q" name="q" type="search" defaultValue={filters.text} maxLength={250} placeholder="Buscar en tareas y notas"/></div>
   <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    <label className="space-y-1 text-xs">Categoría<select name="categoria" className={fieldClass} defaultValue={filters.categoryId===null?"none":filters.categoryId??""}><option value="">Todas</option><option value="none">Sin categoría</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="space-y-1 text-xs">Prioridad<select name="prioridad" className={fieldClass} defaultValue={filters.priority??""}><option value="">Todas</option><option value="high">Alta</option><option value="medium">Media</option><option value="low">Baja</option></select></label>
    <label className="space-y-1 text-xs">Estado<select name="estado" className={fieldClass} defaultValue={filters.state??""}><option value="">Todos</option><option value="pending">Pendientes</option><option value="done">Hechas</option><option value="no-checkbox">Sin tick</option></select></label>
    <label className="space-y-1 text-xs">Planificación<select name="lista" className={fieldClass} defaultValue={filters.planning??""}><option value="">Todas</option><option value="dated">Con fecha</option>{Object.entries(planningLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    <label className="space-y-1 text-xs">Desde<input name="desde" type="date" className={fieldClass} defaultValue={filters.from??""}/></label>
    <label className="space-y-1 text-xs">Hasta<input name="hasta" type="date" className={fieldClass} defaultValue={filters.to??""}/></label>
   </div>
   {filters.from&&filters.to&&filters.from>filters.to&&<p role="alert" className="text-sm text-destructive">La fecha Desde debe ser anterior o igual a Hasta.</p>}
   <div className="flex gap-2"><Button type="submit"><Search size={16}/> Buscar</Button><Button asChild variant="outline"><Link href="/busqueda">Limpiar</Link></Button></div>
  </form>
  <p className="mb-2 text-sm text-muted-foreground" aria-live="polite">{rows.length} {rows.length===1?"resultado":"resultados"}</p>
  <SearchResults tasks={rows} categories={categories} modes={settings?.listSortModes??{}} defaultMode={settings?.sortMode??"manual"}/>
 </>;
}
