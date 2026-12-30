import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft,Plus } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { TaskList } from "@/components/tasks/task-list";
import { ViewHeading } from "@/components/navigation/view";
import { Button } from "@/components/ui/button";
const fieldClass = "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:border-primary sm:text-sm";
import { isCategoryId,isDate,planningKey,planningFromKey,formatDay,planningLabels, type Planning } from "@/lib/tasks/input";
import type { Item } from "@/db/schema";

export default async function CategoryPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{desde?:string;hasta?:string;prioridad?:string;estado?:string}>}){
  await requireAuthenticatedUser();
  const {id}=await params;
  if(id!=="sin-categoria"&&!isCategoryId(id))notFound();
  if(!process.env.DATABASE_URL)notFound();
  const repo=await getMyRepository();
  const [categories,settings,all]=await Promise.all([repo.listCategories(),repo.getPreferences(),repo.listCategoryItems(id==="sin-categoria"?null:id)]);
  const category=categories.find(c=>c.id===id);
  if(id!=="sin-categoria"&&!category)notFound();
  const query=await searchParams;
  const from=isDate(query.desde)?query.desde:"", to=isDate(query.hasta)?query.hasta:"";
  const priority=["high","medium","low"].includes(query.prioridad??"")?query.prioridad:"";
  const state=["pending","done","event"].includes(query.estado??"")?query.estado:"";
  const filtered=all.filter(task=>(!from||!!task.scheduledDate&&task.scheduledDate>=from)&&(!to||!!task.scheduledDate&&task.scheduledDate<=to)&&(!priority||task.priority===priority)&&(!state||(state==="pending"?task.hasCheckbox&&!task.completedAt:state==="done"?task.hasCheckbox&&!!task.completedAt:!task.hasCheckbox)));
  const groups=new Map<string,Item[]>();
  for(const task of filtered){
    const plan:Planning=task.scheduledDate?{date:task.scheduledDate}:{list:task.flexibleList??"week"};
    const key=planningKey(plan);const list=groups.get(key)??[];list.push(task);groups.set(key,list);
  }
  const keys=[...["list:week","list:month","list:someday"].filter(key=>groups.has(key)),...[...groups.keys()].filter(key=>key.startsWith("date:")).sort()];
  return <>
    <Link href="/categorias" className="mb-3 inline-flex gap-2 text-sm text-primary"><ArrowLeft size={16}/> Categorías</Link>
    <div className="flex flex-wrap justify-between gap-2"><ViewHeading title={category?.name??"Sin categoría"}/><Button asChild><Link href={category?"/agregar?categoria="+category.id:"/agregar"}><Plus size={17}/> Agregar tarea</Link></Button></div>
    <form method="get" className="mb-6 grid gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-xs">Desde<input type="date" name="desde" defaultValue={from} className={fieldClass}/></label>
      <label className="space-y-1 text-xs">Hasta<input type="date" name="hasta" defaultValue={to} className={fieldClass}/></label>
      <label className="space-y-1 text-xs">Prioridad<select name="prioridad" defaultValue={priority} className={fieldClass}><option value="">Todas</option><option value="high">Alta</option><option value="medium">Media</option><option value="low">Baja</option></select></label>
      <label className="space-y-1 text-xs">Estado<select name="estado" defaultValue={state} className={fieldClass}><option value="">Todos</option><option value="pending">Pendientes</option><option value="done">Hechas</option><option value="event">Sin tick</option></select></label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit">Filtrar</Button><Button asChild variant="outline"><Link href={"/categorias/"+id}>Limpiar</Link></Button></div>
    </form>
    <div className="space-y-5">
      {keys.map(key=>{const plan=planningFromKey(key)!;return <section key={key}><h2 className="mb-2 text-sm font-semibold capitalize">{"date" in plan?formatDay(plan.date):planningLabels[plan.list]}</h2><TaskList tasks={groups.get(key)!} categories={categories} settings={settings} planning={plan} showQuickAdd={false}/></section>;})}
      {!keys.length&&<p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">No hay tareas para mostrar.</p>}
    </div>
  </>;
}
