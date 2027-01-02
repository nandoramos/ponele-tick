import { isDate } from "./input";

export function shiftDate(date:string, days:number):string {
  if(!isDate(date)||!Number.isInteger(days))throw new Error("Fecha inválida.");
  const result=new Date(date+"T00:00:00Z");result.setUTCDate(result.getUTCDate()+days);
  const value=result.toISOString().slice(0,10);
  if(!isDate(value))throw new Error("Fecha fuera de rango.");
  return value;
}
export function datesBetween(from:string,to:string,limit=42):string[] {
  if(!isDate(from)||!isDate(to)||from>to)return [];
  const dates:string[]=[];
  for(let date=from;date<=to;date=shiftDate(date,1)){
    if(dates.length>=limit)throw new Error("Rango demasiado largo.");
    dates.push(date);if(date===to)break;
  }
  return dates;
}
export function weekDates(date:string,weekStart:"monday"|"sunday"="monday") {
  const weekday=new Date(date+"T00:00:00Z").getUTCDay();
  const start=shiftDate(date,-((weekday+(weekStart==="monday"?6:0))%7));
  return datesBetween(start,shiftDate(start,6));
}
function display(date:string,options:Intl.DateTimeFormatOptions){
  return new Intl.DateTimeFormat("es-UY",{...options,timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
}
/** Relative calendar-day labels (independent of DST and of the time of day). */
export function relativeDayLabel(today:string,date:string):string {
  if(!isDate(today)||!isDate(date))throw new Error("Fecha inválida.");
  const days=Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86_400_000);
  if(days===0)return "Hoy";
  if(days===1)return "Mañana";
  if(days<0)return "Hace "+(-days)+(days===-1?" día":" días");
  if(days<=7)return "Próximo "+display(date,{weekday:"long"});
  return "En "+days+" días";
}
export function navigationDayLabel(today:string,date:string):string {
  return display(date,{weekday:"short",day:"numeric",month:"short",...(today.slice(0,4)!==date.slice(0,4)?{year:"numeric"}:{})});
}
export const dayShort=(date:string)=>display(date,{weekday:"short"});
export const dayLabel=(date:string)=>display(date,{weekday:"long",day:"numeric",month:"long"});
export function weekLabel(from:string,to:string){
 return from.slice(0,7)===to.slice(0,7)?display(from,{day:"numeric"})+" – "+display(to,{day:"numeric",month:"long",year:"numeric"}):display(from,{day:"numeric",month:"short",...(from.slice(0,4)!==to.slice(0,4)?{year:"numeric"}:{})})+" – "+display(to,{day:"numeric",month:"short",year:"numeric"});
}

export function shiftMonth(date:string,months:number):string {
  if(!isDate(date)||!Number.isInteger(months))throw new Error("Mes inválido.");
  const value=new Date(date+"T00:00:00Z"),day=value.getUTCDate();
  value.setUTCDate(1);value.setUTCMonth(value.getUTCMonth()+months);
  const end=new Date(value);end.setUTCMonth(end.getUTCMonth()+1,0);
  value.setUTCDate(Math.min(day,end.getUTCDate()));
  const result=value.toISOString().slice(0,10);
  if(!isDate(result))throw new Error("Mes fuera de rango.");
  return result;
}
export function monthGrid(date:string,weekStart:"monday"|"sunday"="monday"){
  const first=date.slice(0,7)+"-01";
  const last=shiftDate(shiftMonth(first,1),-1);
  const from=weekDates(first,weekStart)[0],to=weekDates(last,weekStart)[6];
  return datesBetween(from,to);
}
export const monthLabel=(date:string)=>display(date,{month:"long",year:"numeric"});
