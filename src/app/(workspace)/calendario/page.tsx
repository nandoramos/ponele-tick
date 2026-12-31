import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Repeat2, Bell } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { TaskList } from "@/components/tasks/task-list";
import { MidnightRefresh } from "@/components/tasks/midnight-refresh";
import { formatDay, isDate, localDate, validTimezone } from "@/lib/tasks/input";
import { dayShort, monthGrid, monthLabel, shiftMonth } from "@/lib/tasks/dates";
import { cn } from "@/lib/utils";

export const metadata={title:"Calendario | Ponele Tick"};
const navClass="grid size-10 place-items-center rounded-lg border border-border bg-card hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";

export default async function CalendarPage({searchParams}:{searchParams:Promise<{fecha?:string}>}){
 await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const settings=repo?await repo.getPreferences():undefined;
 const timezone=validTimezone(settings?.timezone),today=localDate(timezone);
 const query=await searchParams;
 let selected=isDate(query.fecha)?query.fecha:today;
 let days:string[];
 try{days=monthGrid(selected,settings?.weekStart);}catch{selected=today;days=monthGrid(today,settings?.weekStart);}
 const [tasks,categories]=repo?await Promise.all([repo.listDateRange(days[0],days[days.length-1]),repo.listCategories()]):[[],[]];
 const categoryMap=new Map(categories.map(c=>[c.id,c]));
 const selectedMonth=selected.slice(0,7);
 const safeShift=(step:number)=>{try{return shiftMonth(selected,step);}catch{return selected;}};
 return <>
   <MidnightRefresh day={today} timezone={timezone}/>
   <ViewHeading title="Calendario"/>
   <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
     <div className="flex items-center gap-2">
       <Link prefetch={false} href={"/calendario?fecha="+safeShift(-1)} className={navClass} aria-label="Mes anterior"><ChevronLeft size={20}/></Link>
       <Link prefetch={false} href="/calendario" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary">Hoy</Link>
       <Link prefetch={false} href={"/calendario?fecha="+safeShift(1)} className={navClass} aria-label="Mes siguiente"><ChevronRight size={20}/></Link>
     </div>
     <h2 className="text-sm font-semibold capitalize">{monthLabel(selected)}</h2>
   </div>
   <section aria-label="Calendario mensual" className="overflow-hidden rounded-xl border border-border bg-card">
     <div className="grid grid-cols-7 border-b border-border bg-background/40">
       {days.slice(0,7).map(date=><div key={date} className="py-2 text-center text-xs font-medium capitalize text-muted-foreground">{dayShort(date)}</div>)}
     </div>
     <div className="grid grid-cols-7 gap-px bg-border">
       {days.map(date=>{
         const rows=tasks.filter(t=>t.scheduledDate===date);
         const colors=[...new Set(rows.map(t=>t.categoryId))].map(id=>({id,label:id?categoryMap.get(id)?.name??"Sin categoría":"Sin categoría",color:id?categoryMap.get(id)?.color??"var(--muted-foreground)":"var(--muted-foreground)"}));
         const chosen=date===selected,otherMonth=date.slice(0,7)!==selectedMonth;
         return <Link key={date} prefetch={false} href={"/calendario?fecha="+date} aria-current={chosen?"date":undefined} aria-label={formatDay(date)+(rows.length?", "+rows.length+" elementos":", sin tareas")} className={cn("relative flex min-h-14 min-w-0 flex-col items-start gap-1 bg-card p-1 hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring sm:min-h-20 md:min-h-28 md:p-2",chosen&&"ring-2 ring-inset ring-primary bg-primary/10",otherMonth&&!chosen&&"bg-background/70 text-muted-foreground")}>
           <span className={cn("grid size-6 place-items-center rounded-full text-xs font-medium sm:size-7 sm:text-sm",date===today&&"bg-primary text-primary-foreground",chosen&&date!==today&&"text-primary font-bold")}>{Number(date.slice(-2))}</span>
           <div className="flex w-full flex-wrap gap-0.5 px-0.5 md:hidden" aria-hidden="true">
             {colors.map(c=><span key={c.id??"none"} title={c.label} className="size-1.5 rounded-full sm:size-2" style={{backgroundColor:c.color}}/>)}
           </div>
           <div className="hidden w-full min-w-0 space-y-1 md:block" aria-hidden="true">
             {rows.slice(0,3).map(task=><div key={task.id} className={cn("flex min-w-0 items-center gap-1 rounded bg-background/50 px-1 py-0.5 text-[11px]",task.completedAt&&"text-muted-foreground line-through")}>
               <span className="size-1.5 shrink-0 rounded-full" style={{backgroundColor:task.categoryId?categoryMap.get(task.categoryId)?.color??"var(--muted-foreground)":"var(--muted-foreground)"}}/>
               <span className="min-w-0 flex-1 truncate">{task.title}</span>
               {task.isEvent&&<CalendarDays size={11} className="shrink-0"/>}{task.seriesId&&<Repeat2 size={11} className="shrink-0"/>}{task.reminders.length>0&&<Bell size={11} className="shrink-0"/>}
             </div>)}
             {rows.length>3&&<p className="px-1 text-[11px] text-muted-foreground">+{rows.length-3} más</p>}
           </div>
         </Link>;
       })}
     </div>
   </section>
   <section className="mt-6" aria-label="Día seleccionado">
     <h2 className="mb-3 text-sm font-semibold capitalize">{formatDay(selected)}{selected===today&&" · Hoy"}</h2>
     <TaskList compact key={selected} tasks={tasks.filter(task=>task.scheduledDate===selected)} categories={categories} settings={settings} planning={{date:selected}}/>
   </section>
 </>;
}
