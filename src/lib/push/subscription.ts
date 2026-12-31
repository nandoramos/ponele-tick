export const deviceCookie="tick-device";
export type PushKeys={endpoint:string;p256dh:string;auth:string};

export function validateSubscription(value:unknown):PushKeys|null{
 if(!value||typeof value!=="object")return null;
 const input=value as Record<string,unknown>,keys=input.keys;
 if(typeof input.endpoint!=="string"||input.endpoint.length>4096||!keys||typeof keys!=="object")return null;
 try{
  const url=new URL(input.endpoint);
  // Restrict outgoing requests to real browser push providers (no arbitrary URLs).
  const host=url.hostname;
  const allowed=host==="fcm.googleapis.com"||host==="android.googleapis.com"||host==="updates.push.services.mozilla.com"||host.endsWith(".push.apple.com")||host.endsWith(".notify.windows.com");
  if(url.protocol!=="https:"||!allowed||url.username||url.password||url.port||url.hash)return null;
 }catch{return null;}
 const {p256dh,auth}=keys as Record<string,unknown>;
 const key=(v:unknown,length:number)=>typeof v==="string"&&/^[A-Za-z0-9_-]+={0,2}$/.test(v)&&Buffer.from(v,"base64url").length===length;
 if(!key(p256dh,65)||!key(auth,16))return null;
 return {endpoint:input.endpoint,p256dh:p256dh as string,auth:auth as string};
}
