"use server";

import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { getDatabase } from "@/db/client";
import { pushRepository } from "@/db/push-repository";
import { isCategoryId } from "@/lib/tasks/input";
import { deviceCookie,validateSubscription } from "./subscription";

export async function registerPushAction(value:unknown){
 const user=await requireAuthenticatedUser();
 if(!process.env.DATABASE_URL||!process.env.VAPID_PUBLIC_KEY||!process.env.VAPID_PRIVATE_KEY||!process.env.VAPID_SUBJECT||!process.env.PUSH_DISPATCH_SECRET)return {error:"El envío de avisos aún no está configurado."};
 const keys=validateSubscription(value);if(!keys)return {error:"Suscripción push inválida o navegador no compatible."};
 try{
  await getMyRepository();
  const jar=await cookies();const existing=jar.get(deviceCookie)?.value;
  const id=isCategoryId(existing)?existing:randomUUID();
  await pushRepository(getDatabase()).register(user.id,id,keys);
  jar.set(deviceCookie,id,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*365});
  revalidatePath("/configuracion");return {};
 }catch{return {error:"No pudimos activar los avisos."};}
}
export async function revokePushAction(){
 const user=await requireAuthenticatedUser();
 try{
  const id=(await cookies()).get(deviceCookie)?.value;
  if(isCategoryId(id)&&process.env.DATABASE_URL)await pushRepository(getDatabase()).revoke(user.id,id);
  revalidatePath("/configuracion");return {};
 }catch{return {error:"No pudimos desactivar los avisos."};}
}
