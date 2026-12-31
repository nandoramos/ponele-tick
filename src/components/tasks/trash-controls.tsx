"use client";

import { useState,useTransition } from "react";
import { RotateCcw,Trash2 } from "lucide-react";
import { restoreTrashAction,purgeTrashAction } from "@/lib/tasks/actions";
import { Button } from "@/components/ui/button";
export function TrashControls({id,label,count=1}:{id?:string;label:string;count?:number}){
 const [pending,startTransition]=useTransition(),[error,setError]=useState("");
 function execute(kind:"restore"|"purge"){
  if(pending)return;
  if(kind==="purge"&&!window.confirm(id?"¿Eliminar definitivamente "+label+"? No se puede deshacer.":"¿Vaciar la papelera? Se eliminarán definitivamente los "+count+" elementos. No se puede deshacer."))return;
  setError("");startTransition(async()=>{try{const result=kind==="restore"&&id?await restoreTrashAction(id):await purgeTrashAction(id??null,true);if(result.error)setError(result.error);}catch{setError("No pudimos completar la acción.");}});
 }
 return <div className="space-y-1">
   <div className="flex flex-wrap gap-2">
     {id&&<Button variant="outline" disabled={pending} onClick={()=>execute("restore")}><RotateCcw size={15}/> Restaurar</Button>}
     <Button variant="outline" className="text-destructive" disabled={pending} onClick={()=>execute("purge")}><Trash2 size={15}/>{pending?"Procesando…":id?"Eliminar definitivamente":"Vaciar papelera"}</Button>
   </div>
   {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
 </div>;
}
