"use client";
import {useEffect,useState} from "react";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
export function AppVersionNotice({initialVersion}:{initialVersion:string|null}){
 const [available,setAvailable]=useState(false),[dismissed,setDismissed]=useState(false);
 useEffect(()=>{if(!initialVersion)return;let active=true,inFlight=false;
  async function check(){if(inFlight||document.hidden||!navigator.onLine)return;inFlight=true;try{const response=await fetch("/api/app-version",{cache:"no-store"});if(!response.ok)return;const data=await response.json();if(active&&typeof data.version==="string"&&data.version!==initialVersion)setAvailable(true)}catch{}finally{inFlight=false}}
  const visible=()=>{if(!document.hidden)void check()};window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);const timer=window.setInterval(visible,300000);return()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible)};
 },[initialVersion]);
 return available&&!dismissed?<aside className="ps-version-notice" role="status"><span>A new PodScape version is available.</span><button data-ps-action="primary" type="button" onClick={()=>{if(canLeaveInlineWorkflow())window.location.reload()}}>Refresh</button><button data-ps-action="secondary" type="button" onClick={()=>setDismissed(true)}>Later</button></aside>:null
}
