import { RRule } from "rrule";
import { isDate } from "../tasks/input";

export const frequencies = ["daily","weekly","monthly","yearly"] as const;
export type Frequency = typeof frequencies[number];
export type EndRule = {type:"never"} | {type:"date";date:string} | {type:"count";count:number};
export type RecurrenceRule = {frequency:Frequency;interval:number;weekdays:number[];monthMode:"day"|"ordinal";monthDay:number;ordinal:number;ordinalWeekday:number;end:EndRule};
export const weekdayNames=["lunes","martes","miércoles","jueves","viernes","sábado","domingo"];
const days=[RRule.MO,RRule.TU,RRule.WE,RRule.TH,RRule.FR,RRule.SA,RRule.SU];

export function defaultRule(start:string):RecurrenceRule {
  const d=new Date(start+"T00:00:00Z");
  const weekday=(d.getUTCDay()+6)%7;
  return {frequency:"daily",interval:1,weekdays:[weekday],monthMode:"day",monthDay:d.getUTCDate(),ordinal:Math.ceil(d.getUTCDate()/7),ordinalWeekday:weekday,end:{type:"never"}};
}

export function parseRecurrence(form:FormData,start:string):{ok:true;rule:RecurrenceRule|null}|{ok:false;error:string} {
  const raw=form.get("recurrence");
  if(raw===null||raw==="none")return {ok:true,rule:null};
  if(!isDate(start))return {ok:false,error:"La repetición necesita una fecha de inicio."};
  if(!frequencies.includes(raw as Frequency))return {ok:false,error:"Frecuencia inválida."};
  const rule=defaultRule(start);
  rule.frequency=raw as Frequency;
  const number=(key:string,fallback:number)=>{const v=form.get(key);return v===null?fallback:Number(v);};
  rule.interval=number("interval",1);
  if(!Number.isInteger(rule.interval)||rule.interval<1||rule.interval>999)return {ok:false,error:"El intervalo debe estar entre 1 y 999."};
  if(rule.frequency==="weekly"){
    rule.weekdays=[...new Set(form.getAll("weekdays").map(Number))].sort((a,b)=>a-b);
    if(!rule.weekdays.length||rule.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6))return {ok:false,error:"Elegí al menos un día de la semana."};
  }
  if(rule.frequency==="monthly"){
    rule.monthMode=form.get("monthMode")==="ordinal"?"ordinal":"day";
    rule.monthDay=number("monthDay",rule.monthDay);
    rule.ordinal=number("ordinal",rule.ordinal);
    rule.ordinalWeekday=number("ordinalWeekday",rule.ordinalWeekday);
    if(!Number.isInteger(rule.monthDay)||rule.monthDay<1||rule.monthDay>31||![-1,1,2,3,4,5].includes(rule.ordinal)||!Number.isInteger(rule.ordinalWeekday)||rule.ordinalWeekday<0||rule.ordinalWeekday>6)return {ok:false,error:"Repetición mensual inválida."};
  }
  const end=form.get("recurrenceEnd");
  if(end==="date"){
    const date=form.get("endDate");if(!isDate(date)||date<start)return {ok:false,error:"La fecha final debe ser igual o posterior al inicio."};
    rule.end={type:"date",date};
  }else if(end==="count"){
    const count=number("endCount",1);if(!Number.isInteger(count)||count<1||count>10000)return {ok:false,error:"Ingresá entre 1 y 10.000 apariciones."};
    rule.end={type:"count",count};
  }else if(end!==null&&end!=="never")return {ok:false,error:"Finalización inválida."};
  return {ok:true,rule};
}

export function recurrenceDates(rule:RecurrenceRule,start:string,from:string,to:string):string[]{
  if(!isDate(start)||!isDate(from)||!isDate(to)||from>to||to<start)return [];
  const freq={daily:RRule.DAILY,weekly:RRule.WEEKLY,monthly:RRule.MONTHLY,yearly:RRule.YEARLY}[rule.frequency];
  const dtstart=new Date(start+"T00:00:00Z");
  const rrule=new RRule({
    freq,interval:rule.interval,dtstart,wkst:RRule.MO,
    ...(rule.frequency==="weekly"?{byweekday:rule.weekdays.map(d=>days[d])}:{}),
    ...(rule.frequency==="monthly"?(rule.monthMode==="day"?{bymonthday:rule.monthDay}:{byweekday:days[rule.ordinalWeekday].nth(rule.ordinal)}):{}),
    ...(rule.end.type==="date"?{until:new Date(rule.end.date+"T00:00:00Z")}:rule.end.type==="count"?{count:rule.end.count}:{}),
  });
  return rrule.between(new Date(from+"T00:00:00Z"),new Date(to+"T00:00:00Z"),true).map(value=>value.toISOString().slice(0,10));
}

export function recurrenceSummary(rule:RecurrenceRule) {
  const unit={daily:["día","días"],weekly:["semana","semanas"],monthly:["mes","meses"],yearly:["año","años"]}[rule.frequency];
  let result=rule.interval===1?"Cada "+unit[0]:"Cada "+rule.interval+" "+unit[1];
  if(rule.frequency==="weekly")result+=": "+rule.weekdays.map(day=>weekdayNames[day]).join(", ");
  if(rule.frequency==="monthly")result+=rule.monthMode==="day"?", el día "+rule.monthDay:", "+({"-1":"último","1":"primer","2":"segundo","3":"tercer","4":"cuarto","5":"quinto"}[String(rule.ordinal)]??"")+" "+weekdayNames[rule.ordinalWeekday];
  if(rule.end.type==="date")result+=" · hasta "+rule.end.date.split("-").reverse().join("/");
  if(rule.end.type==="count")result+=" · "+rule.end.count+" apariciones";
  return result;
}
