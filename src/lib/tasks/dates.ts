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
export const dayShort=(date:string)=>display(date,{weekday:"short"});
export const dayLabel=(date:string)=>display(date,{weekday:"long",day:"numeric",month:"long"});
export function weekLabel(from:string,to:string){
 return from.slice(0,7)===to.slice(0,7)?display(from,{day:"numeric"})+" – "+display(to,{day:"numeric",month:"long",year:"numeric"}):display(from,{day:"numeric",month:"short",...(from.slice(0,4)!==to.slice(0,4)?{year:"numeric"}:{})})+" – "+display(to,{day:"numeric",month:"short",year:"numeric"});
}
