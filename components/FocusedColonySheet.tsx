"use client";
import {useEffect,useId,useRef,type ReactNode} from "react";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./FocusedColonySheet.module.css";

/** Native modal top layer: prevents background interaction and nav overlap. */
export function FocusedColonySheet({title,children,onClose,disabled,dirty,saving,footer}:{title:string;children:ReactNode;onClose:()=>void;disabled:boolean;dirty:boolean;saving:boolean;footer?:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 const titleId=useId();
 useEffect(()=>{
  const dialog=ref.current;if(!dialog)return;
  const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const root=document.documentElement,body=document.body,oldRoot=root.style.overflow,oldBody=body.style.overflow;
  const x=window.scrollX,y=window.scrollY;
  dialog.showModal();root.style.overflow="hidden";body.style.overflow="hidden";
  return ()=>{
   if(dialog.open)dialog.close();root.style.overflow=oldRoot;body.style.overflow=oldBody;
   if(opener?.isConnected)opener.focus({preventScroll:true});window.scrollTo(x,y);
  };
 },[]);
 return <dialog ref={ref} className={styles.sheet} aria-labelledby={titleId} data-ps-inline-panel data-dirty={dirty?"true":undefined} data-saving={saving?"true":undefined} onCancel={event=>{event.preventDefault();onClose()}}>
  <header className={styles.header}><h2 id={titleId}>{title}</h2><button type="button" data-ps-action="icon" aria-label="Close workflow" disabled={disabled} onClick={onClose}><PodscapeLineIcon name="close"/></button></header>
  <div className={styles.content}>{children}</div>{footer?<footer className={styles.footer}>{footer}</footer>:null}
 </dialog>;
}
