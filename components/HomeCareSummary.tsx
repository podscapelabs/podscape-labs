"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./PodscapeHome.module.css";
type Counts={due:number;overdue:number;scheduled:number;unscheduled:number};
export function HomeCareSummary({binIds,userId}:{binIds:string[]|null;userId:string|null}){
 const [counts,setCounts]=useState<Counts|null>(null);
 useEffect(()=>{
  if(!binIds){setCounts(null);return;}
  const refresh=()=>{
   const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
   const next={due:0,overdue:0,scheduled:0,unscheduled:0};
   for(const id of binIds){
    try{
     const raw=JSON.parse(localStorage.getItem("podscape-keeper-reminder-"+id)||"null");
     if(!raw||!Number.isInteger(raw.intervalDays)||raw.intervalDays<1||raw.intervalDays>365||typeof raw.lastMisted!=="string"){next.unscheduled++;continue;}
     const date=new Date(raw.lastMisted+"T12:00:00");if(!Number.isFinite(date.getTime())){next.unscheduled++;continue;}
     date.setDate(date.getDate()+raw.intervalDays);date.setHours(0,0,0,0);
     next.scheduled++;if(date.getTime()<today.getTime())next.overdue++;else if(date.getTime()===today.getTime())next.due++;
    }catch{next.unscheduled++;}
   }
   setCounts(next);
  };
  refresh();window.addEventListener("focus",refresh);window.addEventListener("storage",refresh);
  const interval=window.setInterval(refresh,60000);
  return ()=>{window.removeEventListener("focus",refresh);window.removeEventListener("storage",refresh);window.clearInterval(interval);};
 },[binIds]);
 return <section className={styles.summaryWidget} aria-label="Care Schedule">
  <div className={styles.summaryWidgetHeading}><h2>Care Schedule</h2><PodscapeLineIcon name="calendar"/></div>
  {!userId?<p><Link href="/account/login">Sign in</Link> to see your colony care.</p>:binIds===null?<p>Colony records are unavailable. <Link href="/keeper">Open Manager →</Link></p>:!counts?<p>Loading saved schedules…</p>:!binIds.length?<p><Link href="/keeper/new">Add your first bin →</Link></p>:<>
  <div className={styles.summaryWidgetGrid}>{[{name:"Due today",value:counts.due},{name:"Overdue",value:counts.overdue},{name:"Scheduled",value:counts.scheduled},{name:"Not set",value:counts.unscheduled}].map(item=><Link href="/keeper/schedule" key={item.name}><strong>{item.value}</strong><small>{item.name}</small></Link>)}</div>
  <p className={styles.summaryWidgetNote}>Based on misting schedules saved on this device. <Link href="/keeper/schedule">Open schedule →</Link></p></>}
 </section>;
}
