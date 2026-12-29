"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {canReturnToColoniesPortal,canReturnFromWorkspace} from "./AppSwipeBack";

export function ColonyWorkspaceClose({title,routeKey,returnToPortal=false}:{title:string;routeKey:string;returnToPortal?:boolean}){
 const router=useRouter();
 const [closing,setClosing]=useState(false);
 useEffect(()=>{router.prefetch("/keeper/collection")},[router]);
 useEffect(()=>{if(!closing)return;const timer=window.setTimeout(()=>setClosing(false),5000);return()=>window.clearTimeout(timer)},[closing]);
 function close(){
  if(closing||!canLeaveInlineWorkflow())return;
  setClosing(true);
  if(returnToPortal?canReturnToColoniesPortal():canReturnFromWorkspace(routeKey))router.back();
  else router.replace("/keeper/collection");
 }
 return <button data-ps-action="icon" type="button" aria-label={"Close "+title} aria-busy={closing} disabled={closing} onClick={close}><PodscapeLineIcon name="close"/></button>;
}
