import { CalendarDays,Repeat2,Trash2 } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading,EmptyView } from "@/components/navigation/view";
import { TrashControls } from "@/components/tasks/trash-controls";
import { formatDay,planningLabels,validTimezone } from "@/lib/tasks/input";
import type { Item } from "@/db/schema";

export const metadata={title:"Papelera | Ponele Tick"};
export default async function TrashPage(){
 await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const [rows,categories,settings]=repo?await Promise.all([repo.listTrashed(),repo.listCategories(),repo.getPreferences()]):[[],[],undefined];
 const timezone=validTimezone(settings?.timezone),categoryMap=new Map(categories.map(c=>[c.id,c]));
 const groups=new Map<string,Item[]>();
 for(const row of rows){const key=row.seriesDeletionId??row.id;const group=groups.get(key)??[];group.push(row);groups.set(key,group);}
 const dateTime=(value:Date)=>new Intl.DateTimeFormat("es-UY",{dateStyle:"medium",timeStyle:"short",timeZone:timezone}).format(value);
 return <>
  <div className="flex flex-wrap justify-between gap-2"><ViewHeading title="Papelera">Los elementos eliminados se conservan hasta que decidas borrarlos definitivamente.</ViewHeading>{rows.length>0&&<TrashControls label="la papelera" count={rows.length}/>}</div>
  {rows.length===0?<EmptyView icon={Trash2} title="La papelera está vacía"/>:<div className="space-y-3">
   {[...groups.values()].map(group=>{
    const row=group[0],batch=!!row.seriesDeletionId,category=row.categoryId?categoryMap.get(row.categoryId):undefined;
    return <section key={row.seriesDeletionId??row.id} className="space-y-2 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start gap-2"><h2 className="min-w-0 break-words font-semibold">{row.title}</h2>{row.isEvent&&<CalendarDays size={17} className="text-muted-foreground" aria-label="Evento"/>}{row.seriesId&&<Repeat2 size={17} className="text-muted-foreground" aria-label="Recurrente"/>}</div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2.5 rounded-full" style={{backgroundColor:category?.color??"var(--muted-foreground)"}}/>{category?.name??"Sin categoría"} · {row.scheduledDate?formatDay(row.scheduledDate):planningLabels[row.flexibleList??"week"]}</p>
      {row.deletedAt&&<p className="text-xs text-muted-foreground">Eliminada: {dateTime(row.deletedAt)}</p>}
      {batch&&<details><summary className="cursor-pointer text-sm text-primary">Borrado de serie · {group.length} apariciones guardadas</summary><p className="mt-1 text-xs text-muted-foreground">Restaurar recupera el tramo eliminado, incluidas las apariciones que aún no habían sido generadas.</p><ul className="mt-2 space-y-1">{group.map(item=><li key={item.id} className="text-xs">{item.scheduledDate?formatDay(item.scheduledDate):item.title}{item.completedAt?" · hecha":""}</li>)}</ul></details>}
      <TrashControls id={row.id} label={batch?"el tramo de la serie «"+row.title+"»":"«"+row.title+"»"}/>
    </section>;
   })}
  </div>}
 </>;
}
