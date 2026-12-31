"use client";

import { useEffect,useSyncExternalStore } from "react";
import { Download,WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:"accepted"|"dismissed"}>};
let installEvent:InstallEvent|null=null;
const notifyInstall=()=>window.dispatchEvent(new Event("tick-install-state"));
function installSnapshot(){return window.matchMedia("(display-mode: standalone)").matches?"standalone":installEvent?"available":"manual";}
function subscribeInstall(fn:()=>void){window.addEventListener("tick-install-state",fn);const media=window.matchMedia("(display-mode: standalone)");media.addEventListener("change",fn);return ()=>{window.removeEventListener("tick-install-state",fn);media.removeEventListener("change",fn);};}
function subscribeConnection(fn:()=>void){window.addEventListener("online",fn);window.addEventListener("offline",fn);return ()=>{window.removeEventListener("online",fn);window.removeEventListener("offline",fn);};}
export function PwaRuntime(){
 const online=useSyncExternalStore(subscribeConnection,()=>navigator.onLine,()=>true);
 useEffect(()=>{
  if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).catch(()=>{});
  const onPrompt=(event:Event)=>{event.preventDefault();installEvent=event as InstallEvent;notifyInstall();};
  const installed=()=>{installEvent=null;notifyInstall();};
  window.addEventListener("beforeinstallprompt",onPrompt);window.addEventListener("appinstalled",installed);
  return ()=>{window.removeEventListener("beforeinstallprompt",onPrompt);window.removeEventListener("appinstalled",installed);};
 },[]);
 if(online)return null;
 return <div role="status" className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-warning px-3 py-2 text-sm font-medium text-warning-foreground"><WifiOff size={17}/> Sin conexión. Los cambios no se guardarán hasta que vuelvas a conectarte y los confirmes.</div>;
}
export function InstallPwa(){
 const state=useSyncExternalStore(subscribeInstall,installSnapshot,()=>"manual");
 async function install(){
  const event=installEvent;if(!event)return;
  try{await event.prompt();await event.userChoice;}catch{}finally{installEvent=null;notifyInstall();}
 }
 return <section className="space-y-2 rounded-xl border border-border bg-card p-4 sm:p-5">
  <h2 className="flex items-center gap-2 font-semibold"><Download size={17}/> Instalar aplicación</h2>
  {state==="standalone"?<p className="text-sm text-muted-foreground">Estás usando Ponele Tick como aplicación instalada.</p>:state==="available"?<Button onClick={()=>void install()} variant="outline">Instalar Ponele Tick</Button>:<p className="text-sm text-muted-foreground">En Chrome de Android, abrí el menú ⋮ y elegí Instalar aplicación o Agregar a pantalla principal.</p>}
 </section>;
}
