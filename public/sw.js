/* global self, clients */
// Online-first MVP. Never store authenticated responses, tasks, or mutations.
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(clients.claim()));
const offlinePage='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10121d"><title>Ponele Tick · Sin conexión</title><style>body{background:#10121d;color:#f3f4f6;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px;box-sizing:border-box}main{max-width:360px}a{color:#a5b4fc}</style><main><h1>Sin conexión</h1><p>Ponele Tick necesita internet para consultar y guardar tus tareas. Conectate y volvé a intentar.</p><a href="/">Volver a intentar</a></main></html>';
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||request.mode!=="navigate"||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(request,{cache:"no-store"}).catch(()=>new Response(offlinePage,{status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}})));
});
