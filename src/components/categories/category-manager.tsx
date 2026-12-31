"use client";
import { useState,useTransition } from "react";
import { brand } from "@/lib/brand";
import Link from "next/link";
import { Plus,Pencil,Trash2,ChevronRight,ArrowUp,ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/tasks/task-form";
import { DragHandle } from "@/components/tasks/drag-handle";
import { CategoryIcon } from "./category-icon";
import { categoryIcons } from "@/lib/categories/input";
import { saveCategoryAction,deleteCategoryAction,reorderCategoryAction } from "@/lib/categories/actions";

const iconLabels = {house:"Casa",dumbbell:"Deporte",briefcase:"Trabajo",user:"Personal",heart:"Corazón","shopping-cart":"Compras",book:"Estudio",car:"Auto",star:"Estrella",leaf:"Naturaleza"};
type Category={id:string;name:string;color:string;icon:string};
export function CategoryManager({categories}:{categories:Category[]}){
  const [editing,setEditing]=useState<Category|"new"|null>(null);
  const [name,setName]=useState("");
  const [color,setColor]=useState(brand.primary);
  const [icon,setIcon]=useState<string>("house");
  const [error,setError]=useState("");
  const [busy,startTransition]=useTransition();
  function edit(category:Category|"new"){
    setEditing(category);setName(category==="new"?"":category.name);setColor(category==="new"?brand.primary:category.color);setIcon(category==="new"?"house":category.icon);setError("");
  }
  function run(action:()=>Promise<{error?:string}>,close=false){
    setError("");
    startTransition(async()=>{try{const result=await action();if(result.error)setError(result.error);else if(close)setEditing(null);}
    catch{setError("No pudimos guardar el cambio.");}});
  }
  return <div className="max-w-2xl space-y-4">
    <Button onClick={()=>edit("new")} disabled={busy}><Plus size={17}/> Nueva categoría</Button>
    {editing && <form action={form=>run(()=>saveCategoryAction(editing==="new"?null:editing.id,form),true)} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">{editing==="new"?"Nueva categoría":"Editar categoría"}</h2>
      <label className="block space-y-1 text-sm"><span>Nombre</span><input name="name" required maxLength={60} className={fieldClass} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label className="flex items-center gap-3 text-sm">Color <input aria-label="Color" type="color" name="color" value={color} onChange={e=>setColor(e.target.value)} className="size-11 rounded cursor-pointer"/></label>
      <input type="hidden" name="icon" value={icon}/>
      <fieldset><legend className="mb-2 text-sm">Ícono</legend><div className="flex flex-wrap gap-2">{categoryIcons.map(value=><button key={value} type="button" aria-label={iconLabels[value]} aria-pressed={icon===value} onClick={()=>setIcon(value)} className={"grid size-11 place-items-center rounded-lg border "+(icon===value?"border-primary bg-primary/10":"border-border")}><CategoryIcon icon={value} color={color}/></button>)}</div></fieldset>
      <div className="flex items-center gap-3 rounded-lg border border-border p-3"><CategoryIcon icon={icon} color={color}/><span className="text-sm">{name||"Vista previa"}</span></div>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={()=>setEditing(null)} disabled={busy}>Cancelar</Button><Button disabled={busy||!name.trim()}>Guardar</Button></div>
    </form>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <div data-list-key="categories" data-sort-mode="manual" className="divide-y divide-border rounded-xl border border-border bg-card">
      {categories.map((category,index)=><div key={category.id} data-task-id={category.id} className="flex min-h-14 items-center gap-2 px-2 py-1 data-[drop-highlight=true]:bg-primary/15">
        <DragHandle id={category.id} disabled={busy} onDrop={target=>{if(target.key==="categories"&&target.targetId)run(()=>reorderCategoryAction(category.id,target.targetId!,target.after));}}/>
        <Link href={"/categorias/"+category.id} className="flex min-w-0 flex-1 items-center gap-3 py-2 hover:text-primary"><CategoryIcon icon={category.icon} color={category.color}/><span className="min-w-0 flex-1 truncate text-sm">{category.name}</span><ChevronRight size={15} className="text-muted-foreground"/></Link>
        <button type="button" aria-label="Subir categoría" disabled={busy||index===0} onClick={()=>run(()=>reorderCategoryAction(category.id,categories[index-1].id,false))} className="size-7 text-muted-foreground disabled:opacity-30"><ArrowUp size={16}/></button>
        <button type="button" aria-label="Bajar categoría" disabled={busy||index===categories.length-1} onClick={()=>run(()=>reorderCategoryAction(category.id,categories[index+1].id,true))} className="size-7 text-muted-foreground disabled:opacity-30"><ArrowDown size={16}/></button>
        <button type="button" aria-label={"Editar "+category.name} onClick={()=>edit(category)} disabled={busy} className="size-8 text-muted-foreground"><Pencil size={16}/></button>
        <button type="button" aria-label={"Eliminar "+category.name} disabled={busy} className="size-8 text-destructive" onClick={()=>{if(window.confirm("¿Eliminar esta categoría? Sus tareas quedarán sin categoría."))run(()=>deleteCategoryAction(category.id));}}><Trash2 size={16}/></button>
      </div>)}
      <Link href="/categorias/sin-categoria" className="flex items-center justify-between px-4 py-4 text-sm hover:text-primary">Sin categoría<ChevronRight size={17}/></Link>
    </div>
  </div>;
}
