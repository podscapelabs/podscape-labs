"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {CARE_SCHEDULE_CHANGED,parseCareReminder,careDaysUntil,type CareReminder} from "@/lib/care-schedule-date";
import styles from "./KeeperCollectionHub.module.css";
type Bin={id:string;name:string;species:string;label:string};
type Reminder=CareReminder;
export function KeeperCareSchedule({bins,embedded=false}:{bins:Bin[];embedded?:boolean}){
 const [records,setRecords]=useState<Record<string,Reminder>>({});
 useEffect(()=>{const refresh=()=>{const next:Record<string,Reminder>={};for(const bin of bins)try{const value=parseCareReminder(JSON.parse(localStorage.getItem("podscape-keeper-reminder-"+bin.id)||"null"));if(value)next[bin.id]=value;}catch{}setRecords(next);};refresh();window.addEventListener(CARE_SCHEDULE_CHANGED,refresh);window.addEventListener("focus",refresh);window.addEventListener("storage",refresh);const timer=window.setInterval(refresh,60000);return ()=>{window.removeEventListener(CARE_SCHEDULE_CHANGED,refresh);window.removeEventListener("focus",refresh);window.removeEventListener("storage",refresh);window.clearInterval(timer)};},[bins]);
 const now=new Date();
 const upcoming=bins.map(bin=>({...bin,record:records[bin.id],days:careDaysUntil(records[bin.id],now)})).sort((a,b)=>(a.days??Infinity)-(b.days??Infinity));
 const [savedMessage,setSavedMessage]=useState("");
 function saveInterval(binId:string,value:number){
  if(!Number.isInteger(value)||value<0||value>365)return;
  const key="podscape-keeper-reminder-"+binId;
  try{
   if(value===0){localStorage.removeItem(key);setRecords(old=>{const next={...old};delete next[binId];return next;});}
   else{
    let prior:Record<string,unknown>={};
    try{const stored=JSON.parse(localStorage.getItem(key)||"null");if(stored&&typeof stored==="object"&&!Array.isArray(stored))prior=stored}catch{}
    const previous=records[binId];
    const lastMisted=previous?.lastMisted||"";
    const next={...prior,intervalDays:value,lastMisted,updatedAt:new Date().toISOString()};
    localStorage.setItem(key,JSON.stringify(next));
    setRecords(old=>({...old,[binId]:{intervalDays:value,lastMisted}}));
   }
   window.dispatchEvent(new Event(CARE_SCHEDULE_CHANGED));setSavedMessage("Schedule saved on this device.");
  }catch{setSavedMessage("Could not save this schedule on this device.")}
 }
 return <section className={embedded?styles.embeddedSchedule:styles.hub} aria-label="Care schedule">
  {!embedded?<div className={styles.top}><div><h2>Care schedule</h2><p>Your misting rotation across all bins.</p></div><Link className={styles.scan} href="/keeper?workflow=care">Quick Care →</Link></div>:null}
  <p className={styles.empty}>Choose an interval for each bin. Schedules are optional, saved on this device, and are not husbandry recommendations or automatic notifications.</p>
  {savedMessage?<p role="status" className={styles.empty}>{savedMessage}</p>:null}
  <div className={styles.groups}>{upcoming.length?upcoming.map(bin=><div key={bin.id} className={styles.bin}>
    <Link href={"/keeper/"+bin.id}><strong>{bin.species} · {bin.name}</strong><small>{bin.label||"No location"} · {!bin.record?"Not set":bin.days===null?"Awaiting first misting":bin.days<0?Math.abs(bin.days)+"d overdue":bin.days===0?"Due today":"In "+bin.days+" days"}</small></Link>
    <label className={styles.condition}>Interval <select aria-label={"Misting interval for "+bin.species+" "+bin.name} value={bin.record?.intervalDays||0} onChange={event=>saveInterval(bin.id,Number(event.target.value))}>
      <option value={0}>Not set</option>{[...new Set([1,2,3,4,5,7,10,14,21,30,45,60,90,...(bin.record?.intervalDays?[bin.record.intervalDays]:[])])].sort((a,b)=>a-b).map(n=><option value={n} key={n}>Every {n}d</option>)}
    </select></label>
   </div>):<p className={styles.empty}>No bins yet. <Link href="/keeper/new">Add a bin →</Link></p>}</div>
  <p className={styles.empty}>Dates advance when you record misting. Open a bin for detailed settings and care history.</p>
 </section>;
}
