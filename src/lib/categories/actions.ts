"use server";
import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { isCategoryId } from "@/lib/tasks/input";
import { parseCategory } from "./input";

function refresh() {
  for(const path of ["/hoy","/semana","/calendario","/este-mes","/algun-dia","/agregar","/busqueda","/categorias","/papelera"]) revalidatePath(path);
  revalidatePath("/categorias/[id]","page");
  revalidatePath("/tareas/[id]","page");
}

export async function saveCategoryAction(id: string | null, form: FormData): Promise<{error?:string}> {
  await requireAuthenticatedUser();
  const input=parseCategory(form);
  if (!input || (id!==null&&!isCategoryId(id)) || !process.env.DATABASE_URL) return {error:"Completá un nombre, color e ícono válidos."};
  try {
    const repo=await getMyRepository();
    const result=id ? await repo.updateCategory(id,input) : await repo.createCategory(input);
    if(!result)return {error:"Categoría no disponible."};
  }catch{return {error:"No pudimos guardar la categoría."};}
  refresh();return {};
}
export async function deleteCategoryAction(id:string):Promise<{error?:string}> {
  await requireAuthenticatedUser();
  if(!isCategoryId(id)||!process.env.DATABASE_URL)return {error:"Categoría no disponible."};
  try { const repo=await getMyRepository();if(!await repo.removeCategory(id))return {error:"Categoría no disponible."}; }
  catch{return {error:"No pudimos eliminar la categoría."};}
  refresh();return {};
}
export async function reorderCategoryAction(id:string,target:string,after:boolean):Promise<{error?:string}> {
  await requireAuthenticatedUser();
  if(!isCategoryId(id)||!isCategoryId(target)||typeof after!=="boolean"||!process.env.DATABASE_URL)return {error:"Movimiento inválido."};
  try { const repo=await getMyRepository();if(!await repo.reorderCategory(id,target,after))return {error:"Movimiento inválido."}; }
  catch{return {error:"No pudimos ordenar las categorías."};}
  refresh();return {};
}
