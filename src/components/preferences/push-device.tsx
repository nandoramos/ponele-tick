"use client";

import { useState,useSyncExternalStore,useTransition } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { registerPushAction,revokePushAction } from "@/lib/push/actions";

function supported(){
 return window.isSecureContext&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
}
function snapshot(){return supported()?Notification.permission:"unsupported";}
function subscribe(fn:()=>void){window.addEventListener("focus",fn);window.addEventListener("tick-push-permission",fn);return ()=>{window.removeEventListener("focus",fn);window.removeEventListener("tick-push-permission",fn);};}
function keyBytes(key:string){
 const padded=(key+"=".repeat((4-key.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/");
 return Uint8Array.from(atob(padded),c=>c.charCodeAt(0));
}
export function PushDevice({publicKey,initialActive}:{publicKey?:string;initialActive:boolean}){
 const permission=useSyncExternalStore(subscribe,snapshot,()=>"checking");
 const [active,setActive]=useState(initialActive),[error,setError]=useState("");
 const [pending,startTransition]=useTransition();
 function enable(){
  if(!publicKey||!supported())return;
  setError("");
  const request=Notification.requestPermission();
  startTransition(async()=>{
   try{
    const granted=await request;window.dispatchEvent(new Event("tick-push-permission"));
    if(granted!=="granted"){setError("No diste permiso para los avisos.");return;}
    await navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"});
    const registration=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error("Tiempo agotado")),10000))]);
    let existing=await registration.pushManager.getSubscription();
    const applicationServerKey=keyBytes(publicKey);
    if(existing){const old=existing.options.applicationServerKey;const previous=old?new Uint8Array(old):null;if(!previous||previous.length!==applicationServerKey.length||previous.some((value,i)=>value!==applicationServerKey[i])){await existing.unsubscribe();existing=null;}}
    const subscription=existing??await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
    const result=await registerPushAction(subscription.toJSON());
    if(result.error){setError(result.error);return;}
    setActive(true);
   }catch{setError("No pudimos activar los avisos en este dispositivo.");}
  });
 }
 function disable(){
  setError("");startTransition(async()=>{
   try{
    const result=await revokePushAction();if(result.error){setError(result.error);return;}
    setActive(false);
    if("serviceWorker" in navigator){const registration=await navigator.serviceWorker.getRegistration();await (await registration?.pushManager.getSubscription())?.unsubscribe();(await registration?.getNotifications())?.forEach(n=>n.close());}
   }catch{setError("Revisá la conexión y el permiso del navegador.");}
  });
 }
 return <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
  <h2 className="flex items-center gap-2 font-semibold"><Bell size={17}/> Avisos en este dispositivo</h2>
  {!publicKey?<p className="text-sm text-muted-foreground">El servidor de envío aún no está configurado.</p>:permission==="unsupported"?<p className="text-sm text-muted-foreground">Este navegador no admite avisos push.</p>:permission==="denied"?<p className="text-sm text-muted-foreground">El permiso está bloqueado. Habilitalo desde los ajustes del navegador si querés recibir avisos.</p>:<p className="text-sm text-muted-foreground">{active?"Dispositivo vinculado.":"Este dispositivo no está vinculado."}</p>}
  {active?<Button variant="outline" disabled={pending} onClick={disable}>Desactivar en este dispositivo</Button>:<Button disabled={pending||!publicKey||permission==="unsupported"||permission==="denied"||permission==="checking"} onClick={enable}>Activar avisos</Button>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </section>;
}
export function LogoutControl({logout}:{logout:()=>Promise<void>}){
 return <form action={async()=>{
  try{if("serviceWorker" in navigator){const registration=await navigator.serviceWorker.getRegistration();await (await registration?.pushManager.getSubscription())?.unsubscribe();(await registration?.getNotifications())?.forEach(n=>n.close());}}catch{}
  await logout();
 }} className="mt-4"><Button type="submit" variant="outline">Cerrar sesión</Button></form>;
}
