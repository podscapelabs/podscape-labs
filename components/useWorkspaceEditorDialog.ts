"use client";
import {useEffect,useRef} from "react";

/**
 * Common keyboard/focus contract for Home, Manager and Species widget libraries.
 * While open, trap Tab inside the editor, lock background scroll and restore
 * focus to the invoking control after close.
 */
export function useWorkspaceEditorDialog(open:boolean,onClose:()=>void){
 const ref=useRef<HTMLDivElement>(null);
 const returnFocus=useRef<HTMLElement|null>(null);
 const closeRef=useRef(onClose);
 closeRef.current=onClose;
 useEffect(()=>{
  if(!open)return;
  const previousOverflow=document.body.style.overflow;
  returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  document.body.style.overflow="hidden";
  const modal=ref.current?.closest<HTMLDialogElement>("dialog[data-widget-library-modal]");
  if(modal&&!modal.open){modal.showModal()}
  const onCancel=(event:Event)=>{event.preventDefault();closeRef.current()};
  modal?.addEventListener("cancel",onCancel);
  const frame=requestAnimationFrame(()=>{
   const first=ref.current?.querySelector<HTMLElement>(
    "button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])"
   );
   first?.focus();
  });
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==="Escape"){
    if(event.defaultPrevented)return;
    event.preventDefault();
    closeRef.current();
    return;
   }
   if(event.key!=="Tab"||!ref.current)return;
   if(!ref.current.contains(document.activeElement)){event.preventDefault();ref.current.querySelector<HTMLElement>("button:not([disabled]),select:not([disabled])")?.focus();return;}
   const fields=Array.from(ref.current.querySelectorAll<HTMLElement>(
    "button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])"
   )).filter(node=>node.getClientRects().length>0&&!node.closest("[inert]"));
   if(!fields.length){event.preventDefault();return}
   const first=fields[0],last=fields[fields.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  };
  document.addEventListener("keydown",onKey);
  return ()=>{
   cancelAnimationFrame(frame);
   modal?.removeEventListener("cancel",onCancel);
   if(modal?.open)modal.close();
   document.body.style.overflow=previousOverflow;
   document.removeEventListener("keydown",onKey);
   requestAnimationFrame(()=>returnFocus.current?.isConnected&&returnFocus.current.focus());
  };
 },[open]);
 return ref;
}
