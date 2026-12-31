"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { parsePreferences } from "./input";

export type PreferenceActionState={error?:string;saved?:boolean};
export async function savePreferencesAction(_previous:PreferenceActionState,form:FormData):Promise<PreferenceActionState>{
 await requireAuthenticatedUser();
 if(!process.env.DATABASE_URL)return {error:"La base de datos aún no está configurada."};
 const parsed=parsePreferences(form);
 if(!parsed.ok)return {error:parsed.error};
 try{const repo=await getMyRepository();if(!await repo.updatePreferences(parsed.values))return {error:"No pudimos guardar la configuración."};}
 catch{return {error:"No pudimos guardar la configuración."};}
 for(const path of ["/configuracion","/hoy","/semana","/calendario","/agregar","/este-mes","/algun-dia","/categorias","/busqueda"])revalidatePath(path);
 revalidatePath("/categorias/[id]","page");
 return {saved:true};
}
