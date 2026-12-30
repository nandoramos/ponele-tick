"use client";

import { useRef, useState } from "react";
import { GripVertical } from "lucide-react";

export type DropTarget = { key: string; targetId?: string; after: boolean };

export function DragHandle({ id, disabled, onDrop }: { id: string; disabled: boolean; onDrop: (target: DropTarget) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(false);
  const start = useRef({x:0,y:0});
  const highlighted = useRef<HTMLElement | null>(null);
  const [dragging,setDragging] = useState(false);
  function clear() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    active.current = false;
    setDragging(false);
    highlighted.current?.removeAttribute("data-drop-highlight");
    highlighted.current = null;
  }
  return <button type="button" disabled={disabled} aria-label="Arrastrar tarea" title="Arrastrar tarea (mantener presionado en celular)"
    className={"grid size-7 shrink-0 touch-none cursor-grab place-items-center rounded text-muted-foreground disabled:opacity-40 " + (dragging ? "cursor-grabbing bg-accent text-primary" : "")}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current={x:event.clientX,y:event.clientY};
      const begin=()=>{active.current=true;setDragging(true);};
      if (event.pointerType==="touch") timer.current=setTimeout(begin,350); else begin();
    }}
    onPointerMove={event => {
      if (!active.current) {
        if (timer.current && Math.hypot(event.clientX-start.current.x,event.clientY-start.current.y)>10) clear();
        return;
      }
      const element = document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>("[data-task-id],[data-list-key]") ?? null;
      if (highlighted.current!==element) {
        highlighted.current?.removeAttribute("data-drop-highlight");
        element?.setAttribute("data-drop-highlight","true");
        highlighted.current=element;
      }
    }}
    onPointerUp={event => {
      if (active.current) {
        const element=document.elementFromPoint(event.clientX,event.clientY);
        const list=element?.closest<HTMLElement>("[data-list-key]");
        const row=element?.closest<HTMLElement>("[data-task-id]");
        if (list?.dataset.listKey && row?.dataset.taskId!==id) {
          const rect=row?.getBoundingClientRect();
          onDrop({key:list.dataset.listKey,targetId:list.dataset.sortMode==="manual"?row?.dataset.taskId:undefined,after:!!rect && event.clientY>rect.top+rect.height/2});
        }
      }
      clear();
    }}
    onPointerCancel={clear} onLostPointerCapture={clear}>
    <GripVertical size={16} aria-hidden="true" />
  </button>;
}
