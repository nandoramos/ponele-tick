/* global self, clients */
// Online-first MVP. Never store authenticated responses, tasks, or mutations.
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(clients.claim()));
const offlinePage='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#161714"><title>Ponele Tick · Sin conexión</title><style>body{background:#161714;color:#F7F4E9;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px;box-sizing:border-box}main{max-width:360px}a{color:#AFCEA0}</style><main><h1>Sin conexión</h1><p>Ponele Tick necesita internet para consultar y guardar tus tareas. Conectate y volvé a intentar.</p><a href="/">Volver a intentar</a></main></html>';
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||request.mode!=="navigate"||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(request,{cache:"no-store"}).catch(()=>new Response(offlinePage,{status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}})));
});

self.addEventListener("push",event=>{
 event.waitUntil((async()=>{
  try{
   const id=event.data?.json()?.deliveryId;
   if(typeof id!=="string"||!/^[0-9a-f-]{36}$/i.test(id))return;
   // Revalidate the authenticated device and the current task before displaying.
   const response=await fetch("/api/reminders/notification?id="+encodeURIComponent(id),{credentials:"include",cache:"no-store"});
   if(!response.ok)return;
   const payload=await response.json();
   if(typeof payload.taskId!=="string"||!/^[0-9a-f-]{36}$/i.test(payload.taskId))return;
   await self.registration.showNotification(payload.title,{body:payload.body,icon:"/icons/icon-192.png",tag:id,renotify:false,silent:!payload.sound,data:{taskId:payload.taskId,deliveryId:id}});
  }catch{}
 })());
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const id=event.notification.data?.taskId;
 if(typeof id!=="string"||!/^[0-9a-f-]{36}$/i.test(id))return;
 const url=new URL("/tareas/"+id,self.location.origin).href;
 event.waitUntil((async()=>{
  for(const client of await clients.matchAll({type:"window",includeUncontrolled:true})){
   if(new URL(client.url).origin===self.location.origin){try{const navigated=await client.navigate(url);if(navigated){await navigated.focus();return;}}catch{}}
  }
  await clients.openWindow(url);
 })());
});
