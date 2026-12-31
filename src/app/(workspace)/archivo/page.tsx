import { Archive,CheckCircle2,Repeat2 } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading,EmptyView } from "@/components/navigation/view";
import { RestoreArchiveButton } from "@/components/tasks/restore-archive-button";
import { effectiveVersion } from "@/lib/recurrence/series";
import { recurrenceSummary } from "@/lib/recurrence/rules";
import { formatDay,localDate,planningLabels,validTimezone } from "@/lib/tasks/input";
import type { Item } from "@/db/schema";

export const metadata={title:"Archivo | Ponele Tick"};
export default async function ArchivePage(){
 await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const [archived,categories,settings]=repo?await Promise.all([repo.listArchived(),repo.listCategories(),repo.getPreferences()]):[{series:[],rows:[]},[],undefined];
 const timezone=validTimezone(settings?.timezone),today=localDate(timezone);
 const categoryNames=new Map(categories.map(c=>[c.id,c.name]));
 const dateTime=(value:Date)=>new Intl.DateTimeFormat("es-UY",{dateStyle:"medium",timeStyle:"short",timeZone:timezone}).format(value);
 const singles=archived.rows.filter(row=>!row.archiveBatchId);
 function rowDetail(row:Item){return <>
  <div className="text-xs text-muted-foreground capitalize">{row.scheduledDate?formatDay(row.scheduledDate):planningLabels[row.flexibleList??"week"]}{row.scheduledTime?" · "+row.scheduledTime.slice(0,5):""} · {row.categoryId?categoryNames.get(row.categoryId)??"Sin categoría":"Sin categoría"}</div>
  {row.completedAt&&<p className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 size={14}/> Completada: {dateTime(row.completedAt)}</p>}
  {row.notes&&<p className="whitespace-pre-wrap text-sm">{row.notes}</p>}
 </>;}
 return <>
  <ViewHeading title="Archivo">Tareas y rutinas que podés recuperar cuando quieras.</ViewHeading>
  {archived.series.length===0&&singles.length===0?<EmptyView icon={Archive} title="No hay tareas archivadas"/>:<div className="space-y-3">
   {archived.series.map(series=>{
    const current=effectiveVersion(series,today),history=archived.rows.filter(r=>r.archiveBatchId===series.id);
    return <section key={series.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h2 className="flex items-center gap-2 break-words font-semibold"><Repeat2 size={17} className="shrink-0 text-primary"/>{current.title}</h2><p className="mt-1 text-xs text-muted-foreground">{recurrenceSummary(current.rule)}</p>{series.archivedAt&&<p className="mt-1 text-xs text-muted-foreground">Archivada: {dateTime(series.archivedAt)}</p>}</div><RestoreArchiveButton id={series.id} series/></div>
      {current.notes&&<p className="whitespace-pre-wrap text-sm">{current.notes}</p>}
      <details><summary className="cursor-pointer text-sm text-primary">Historial guardado ({history.length})</summary><ul className="mt-2 divide-y divide-border">{history.map(row=><li key={row.id} className="space-y-1 py-2"><p className="text-sm font-medium">{row.title}</p>{rowDetail(row)}</li>)}</ul></details>
    </section>;
   })}
   {singles.map(row=><section key={row.id} className="space-y-2 rounded-xl border border-border bg-card p-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="break-words font-semibold">{row.title}</h2><RestoreArchiveButton id={row.id}/></div>{rowDetail(row)}{row.archivedAt&&<p className="text-xs text-muted-foreground">Archivada: {dateTime(row.archivedAt)}</p>}</section>)}
  </div>}
 </>;
}
