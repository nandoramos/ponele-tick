import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { TaskList } from "@/components/tasks/task-list";
import { MidnightRefresh } from "@/components/tasks/midnight-refresh";
import { WeekView } from "@/components/tasks/week-view";
import { isDate, localDate, validTimezone } from "@/lib/tasks/input";
import { weekDates } from "@/lib/tasks/dates";

export const metadata={title:"Semana | Ponele Tick"};
export default async function WeekPage({searchParams}:{searchParams:Promise<{fecha?:string}>}){
 await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const settings=repo?await repo.getPreferences():undefined;
 const timezone=validTimezone(settings?.timezone),today=localDate(timezone);
 const query=await searchParams;
 let selected=isDate(query.fecha)?query.fecha:today;
 let days:string[];
 try{days=weekDates(selected,settings?.weekStart);}catch{selected=today;days=weekDates(today,settings?.weekStart);}
 const [tasks,categories]=repo?await Promise.all([repo.listDateRange(days[0],days[6]),repo.listCategories()]):[[],[]];
 return <>
   <MidnightRefresh day={today} timezone={timezone}/>
   <ViewHeading title="Semana"/>
   <WeekView key={selected} days={days} today={today} initialDate={selected} blocks={days.map(date=><TaskList compact key={date} tasks={tasks.filter(task=>task.scheduledDate===date)} categories={categories} settings={settings} planning={{date}} showQuickAdd={false}/>)}/>
 </>;
}
