import { timingSafeEqual } from "node:crypto";
import webpush from "web-push";
import { getDatabase } from "@/db/client";
import { dispatchDueReminders } from "@/lib/push/dispatch";

export const runtime="nodejs";
export const dynamic="force-dynamic";
function authorized(request:Request,secret:string){
 const expected=Buffer.from("Bearer "+secret),actual=Buffer.from(request.headers.get("authorization")??"");
 return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
export async function POST(request:Request){
 const secret=process.env.PUSH_DISPATCH_SECRET;
 const publicKey=process.env.VAPID_PUBLIC_KEY,privateKey=process.env.VAPID_PRIVATE_KEY,subject=process.env.VAPID_SUBJECT;
 if(!secret||!publicKey||!privateKey||!subject||!process.env.DATABASE_URL)return Response.json({error:"Envío de avisos no configurado."},{status:503});
 if(!authorized(request,secret))return Response.json({error:"No autorizado."},{status:401});
 try{
  const result=await dispatchDueReminders(getDatabase(),new Date(),async(keys,payload)=>{
   await webpush.sendNotification({endpoint:keys.endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth}},JSON.stringify({deliveryId:payload.deliveryId}),{vapidDetails:{subject,publicKey,privateKey},TTL:1200,urgency:"normal",timeout:10000});
  });
  return Response.json(result,{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"No pudimos procesar los avisos."},{status:500,headers:{"Cache-Control":"no-store"}});}
}
