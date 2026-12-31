import type { MetadataRoute } from "next";

export default function manifest():MetadataRoute.Manifest {
 return {
  id:"/",
  name:"Ponele Tick",
  short_name:"Ponele Tick",
  description:"Organizá tu día, tus planes y tus tareas.",
  start_url:"/",
  scope:"/",
  display:"standalone",
  background_color:"#10121d",
  theme_color:"#10121d",
  lang:"es-UY",
  icons:[
   {src:"/icons/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
   {src:"/icons/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
   {src:"/icons/icon-512-maskable.png",sizes:"512x512",type:"image/png",purpose:"maskable"},
  ],
 };
}
