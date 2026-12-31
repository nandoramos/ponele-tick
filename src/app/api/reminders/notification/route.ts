import { cookies } from "next/headers";
import { getAuthenticatedUser } from "@/lib/auth-session";
import { pushRepository } from "@/db/push-repository";
import { getDatabase } from "@/db/client";
import { isCategoryId } from "@/lib/tasks/input";
import { deviceCookie } from "@/lib/push/subscription";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
export async function GET(request:Request){
 const user=await getAuthenticatedUser();
 const device=(await cookies()).get(deviceCookie)?.value;
 const id=new URL(request.url).searchParams.get("id");
 if(!user||!isCategoryId(device)||!isCategoryId(id)||!process.env.DATABASE_URL)return Response.json({error:"No disponible"},{status:404,headers});
 try{const payload=await pushRepository(getDatabase()).authorizedDelivery(user.id,device,id);return payload?Response.json(payload,{headers}):Response.json({error:"No disponible"},{status:404,headers});}catch{return Response.json({error:"No disponible"},{status:404,headers});}
}
