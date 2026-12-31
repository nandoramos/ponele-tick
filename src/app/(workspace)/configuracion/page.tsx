import { Moon } from "lucide-react";
import { signOut } from "@/auth";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { cookies } from "next/headers";
import { getDatabase } from "@/db/client";
import { pushRepository } from "@/db/push-repository";
import { isCategoryId } from "@/lib/tasks/input";
import { deviceCookie } from "@/lib/push/subscription";
import { PushDevice,LogoutControl } from "@/components/preferences/push-device";
import { InstallPwa } from "@/components/pwa/pwa-runtime";
import { PreferencesForm } from "@/components/preferences/preferences-form";
import { initialPreferences } from "@/lib/preferences/input";

export const metadata={title:"Configuración | Ponele Tick"};
export default async function ConfigurationPage(){
 const user=await requireAuthenticatedUser();
 const repo=process.env.DATABASE_URL?await getMyRepository():null;
 const settings=repo?await repo.getPreferences():undefined;
 const id=(await cookies()).get(deviceCookie)?.value;
 const activeDevice=repo&&isCategoryId(id)?await pushRepository(getDatabase()).activeDevice(user.id,id):false;
 const publicKey=process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT&&process.env.PUSH_DISPATCH_SECRET?process.env.VAPID_PUBLIC_KEY:undefined;
 const {defaultList,defaultPriority,sortMode,weekStart,snoozeMinutes,pushEnabled,notificationSound}=settings??initialPreferences;
 async function logout(){"use server";await requireAuthenticatedUser();await signOut({redirectTo:"/"});}
 return <>
   <ViewHeading title="Configuración"/>
   <div className="max-w-2xl space-y-4">
     <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Cuenta">
       <h2 className="mb-2 font-semibold">Cuenta de Google</h2>
       <p className="break-words text-sm font-medium">{user.name??"Mi cuenta"}</p>{user.email&&<p className="mt-1 break-words text-sm text-muted-foreground">{user.email}</p>}
       <LogoutControl logout={logout}/>
     </section>
     <section className="flex items-center justify-between rounded-xl border border-border bg-card p-4 sm:p-5"><h2 className="font-semibold">Apariencia</h2><span className="flex items-center gap-2 text-sm text-muted-foreground"><Moon size={16}/> Oscura</span></section>
     <InstallPwa/>
     <PushDevice publicKey={publicKey} initialActive={activeDevice}/>
     <PreferencesForm key={String(pushEnabled)} values={{defaultList,defaultPriority,sortMode,weekStart,snoozeMinutes,pushEnabled,notificationSound}}/>
   </div>
 </>;
}
