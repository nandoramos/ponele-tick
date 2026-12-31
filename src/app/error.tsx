"use client";

import { Button } from "@/components/ui/button";
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <main className="mx-auto max-w-lg space-y-4 px-4 py-10"><h1 className="text-xl font-semibold">No pudimos confirmar la operación</h1><p className="text-sm text-muted-foreground">Revisá la conexión. Volvé a consultar antes de reintentar cualquier cambio.</p><Button onClick={reset}>Volver a intentar</Button></main>;
}
