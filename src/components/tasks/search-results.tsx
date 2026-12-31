"use client";

import { useOptimistic,useState,useTransition } from "react";
import { TaskRow,type RowCategory } from "./task-row";
import { planningKey, type Planning } from "@/lib/tasks/input";
import { type TaskRowData } from "@/lib/tasks/rows";
import { moveTaskAction,setTaskCompletionAction } from "@/lib/tasks/actions";
import type { DropTarget } from "./drag-handle";

export type SearchRow = TaskRowData & {plan:Planning;context:string};
export function SearchResults({tasks,categories,modes,defaultMode}:{tasks:SearchRow[];categories:RowCategory[];modes:Record<string,"manual"|"priority">;defaultMode:"manual"|"priority"}){
 const [pending,startTransition]=useTransition(),[error,setError]=useState("");
 const [optimistic,setOptimistic]=useOptimistic(tasks,(rows,change:{id:string;completed:boolean})=>rows.map(row=>row.id===change.id?{...row,completed:change.completed}:row));
 const ordered=[...optimistic].sort((a,b)=>Number(a.completed)-Number(b.completed));
 const categoryMap=new Map(categories.map(c=>[c.id,c]));
 const mode=(key:string)=>modes[key]??defaultMode;
 function execute(fn:()=>Promise<{error?:string}>){if(pending)return;setError("");startTransition(async()=>{try{const result=await fn();if(result.error)setError(result.error);}catch{setError("No pudimos guardar el cambio.");}});}
 function toggle(id:string,completed:boolean){execute(async()=>{setOptimistic({id,completed});return setTaskCompletionAction(id,completed);});}
 function drop(row:SearchRow,target:DropTarget){
  const key=planningKey(row.plan);
  if(key===target.key&&mode(key)!=="manual")return;
  if(row.isRecurring&&key!==target.key){setError("Para mover una aparición recurrente, editá su detalle.");return;}
  execute(()=>moveTaskAction(row.id,target.key,target.targetId,target.after));
 }
 function step(row:SearchRow,direction:-1|1){
  const key=planningKey(row.plan);
  const group=ordered.filter(t=>planningKey(t.plan)===key&&t.completed===row.completed);
  const target=group[group.findIndex(t=>t.id===row.id)+direction];if(target)drop(row,{key,targetId:target.id,after:direction===1});
 }
 return <div className="rounded-xl border border-border bg-card">
   {ordered.length?<ul className="divide-y divide-border">{ordered.map(row=>{
     const key=planningKey(row.plan);
     return <TaskRow key={row.id} task={row} category={row.categoryId?categoryMap.get(row.categoryId):undefined} busy={pending} onToggle={toggle} manual={mode(key)==="manual"} onDrop={target=>drop(row,target)} onMove={target=>execute(()=>moveTaskAction(row.id,target))} onStep={direction=>step(row,direction)} context={row.context} planKey={key} planMode={mode(key)}/>;
   })}</ul>:<p className="p-4 text-sm text-muted-foreground">No hay tareas que coincidan con la búsqueda.</p>}
   {error&&<p role="alert" className="p-3 text-sm text-destructive">{error}</p>}
 </div>;
}
