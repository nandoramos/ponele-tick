"use client";

import { useState,useTransition } from "react";
import { ArchiveRestore } from "lucide-react";
import { restoreArchiveAction } from "@/lib/tasks/actions";
import { Button } from "@/components/ui/button";
export function RestoreArchiveButton({id,series=false}:{id:string;series?:boolean}){
 const [pending,startTransition]=useTransition();const [error,setError]=useState("");
 return <div className="space-y-1">
   <Button variant="outline" disabled={pending} onClick={()=>{setError("");startTransition(async()=>{try{const result=await restoreArchiveAction(id,series);if(result.error)setError(result.error);}catch{setError("No pudimos restaurar.");}});}}><ArchiveRestore size={16}/>{pending?"Restaurando…":"Restaurar"}</Button>
   {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
 </div>;
}
