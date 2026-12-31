"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dayLabel, dayShort, shiftDate, weekLabel } from "@/lib/tasks/dates";
import { QuickAdd } from "./quick-add";
import { cn } from "@/lib/utils";

const modeKey="ponele-tick:week-view";
let fallbackMode:"day"|"week"="week";
function getMode(){try{return localStorage.getItem(modeKey)==="day"?"day":"week";}catch{return fallbackMode;}}
function subscribe(fn:()=>void){window.addEventListener("storage",fn);window.addEventListener("tick-week-mode",fn);return ()=>{window.removeEventListener("storage",fn);window.removeEventListener("tick-week-mode",fn);};}
const serverMode=()=>"week";
function setMode(mode:"day"|"week"){fallbackMode=mode;try{localStorage.setItem(modeKey,mode);}catch{}window.dispatchEvent(new Event("tick-week-mode"));}
const navClass="grid size-10 place-items-center rounded-lg border border-border bg-card hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";

export function WeekView({days,today,initialDate,blocks}:{days:string[];today:string;initialDate:string;blocks:ReactNode[]}) {
  const mode=useSyncExternalStore(subscribe,getMode,serverMode);
  const [selected,setSelected]=useState(initialDate);
  const current=days.includes(selected)?selected:initialDate;
  const safeShift=(step:number)=>{try{return shiftDate(current,step);}catch{return current;}};
  const previous=safeShift(-7),next=safeShift(7);
  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Link prefetch={false} href={"/semana?fecha="+previous} aria-label="Semana anterior" className={navClass}><ChevronLeft size={20}/></Link>
        <Link prefetch={false} href="/semana" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary" onClick={()=>{if(days.includes(today))setSelected(today);}}>Hoy</Link>
        <Link prefetch={false} href={"/semana?fecha="+next} aria-label="Semana siguiente" className={navClass}><ChevronRight size={20}/></Link>
      </div>
      <p className="text-sm font-medium">{weekLabel(days[0],days[6])}</p>
    </div>
    <div className="mb-4 flex rounded-lg border border-border p-1 md:hidden" aria-label="Vista semanal">
      {(["day","week"] as const).map(value=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)} className={cn("flex-1 rounded-md py-2 text-sm",mode===value?"bg-primary text-primary-foreground":"text-muted-foreground")}>{value==="day"?"Día":"Semana"}</button>)}
    </div>
    {mode==="day"&&<div className="mb-4 grid grid-cols-7 gap-1 md:hidden">
      {days.map(date=><button type="button" key={date} aria-label={dayLabel(date)} aria-pressed={current===date} onClick={()=>setSelected(date)} className={cn("flex min-w-0 flex-col items-center rounded-lg border border-border px-1 py-2 capitalize text-xs",current===date?"bg-primary text-primary-foreground":date===today?"border-primary text-primary":"bg-card text-muted-foreground")}><span>{dayShort(date)}</span><span className="text-lg font-semibold">{Number(date.slice(-2))}</span></button>)}
    </div>}
    <div className="space-y-4">
      {days.map((date,i)=><section key={date} className={cn(mode==="day"&&date!==current?"hidden md:block":"",date===today&&"rounded-xl ring-1 ring-primary/50")} aria-label={dayLabel(date)}>
        <div className={cn("flex items-center justify-between gap-2 px-2 py-2",date===today&&"text-primary")}>
          <h2 className="text-sm font-semibold capitalize">{dayLabel(date)}{date===today&&" · Hoy"}</h2>
        </div>
        {blocks[i]}
      </section>)}
    </div>
    <section className="mt-5 space-y-2 rounded-xl border border-border bg-card p-2">
      <label className={cn("flex items-center justify-between gap-3 px-2 text-sm",mode==="day"&&"hidden md:flex")}>Agregar para
        <select aria-label="Día para agregar tarea" value={current} onChange={e=>setSelected(e.target.value)} className="min-w-0 rounded-md border border-border bg-background px-2 py-2 text-sm capitalize">{days.map(date=><option key={date} value={date}>{dayLabel(date)}</option>)}</select>
      </label>
      <QuickAdd key={current} planning={{date:current}}/>
      <Link className="block px-3 py-1 text-xs text-muted-foreground hover:text-primary" href={"/agregar?fecha="+current}>Formulario completo</Link>
    </section>
  </>;
}
