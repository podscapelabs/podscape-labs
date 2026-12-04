"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {CARE_SCHEDULE_CHANGED,parseCareReminder,careDaysUntil} from "@/lib/care-schedule-date";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./PodscapeHome.module.css";
import {WidgetMetric,type WidgetSize} from "./WidgetGrid";
type Counts={due:number;overdue:number;upcoming:number;unscheduled:number;awaiting:number};
export function HomeCareSummary({binIds,userId,size="large"}:{binIds:string[]|null;userId:string|null;size?:WidgetSize}){
 const [counts,setCounts]=useState<Counts|null>(null);
 useEffect(()=>{
  if(!binIds){setCounts(null);return;}
  const refresh=()=>{
   const now=new Date();
   const next={due:0,overdue:0,upcoming:0,unscheduled:0,awaiting:0};
   for(const id of binIds){
    try{
     const reminder=parseCareReminder(JSON.parse(localStorage.getItem("podscape-keeper-reminder-"+id)||"null"));
     const days=careDaysUntil(reminder,now);
     if(!reminder)next.unscheduled++;else if(days===null)next.awaiting++;else if(days<0)next.overdue++;else if(days===0)next.due++;else next.upcoming++;
    }catch{next.unscheduled++;}
   }
   setCounts(next);
  };
  refresh();window.addEventListener("focus",refresh);window.addEventListener("storage",refresh);window.addEventListener(CARE_SCHEDULE_CHANGED,refresh);
  const interval=window.setInterval(refresh,60000);
  return ()=>{window.removeEventListener("focus",refresh);window.removeEventListener("storage",refresh);window.removeEventListener(CARE_SCHEDULE_CHANGED,refresh);window.clearInterval(interval);};
 },[binIds]);
 const dated=counts?counts.due+counts.overdue+counts.upcoming:0;
 const needsCare=counts?counts.due+counts.overdue:0;
 const undated=counts?counts.unscheduled+counts.awaiting:0;
 if(size!=="large")return <WidgetMetric title="Care Schedule" icon="calendar" tone={needsCare>0?"attention":"neutral"} metrics={!userId||!counts?[{label:!userId?"Sign in":binIds===null?"Unavailable":"Loading",value:"—"}]:!binIds?.length?[{label:"Active bins",value:0}]:!dated?[{label:"Bins without dated care",value:undated}]:size==="small"?[{label:"Scheduled bins need care",value:needsCare}]:[{label:"Due today",value:counts.due},{label:"Overdue",value:counts.overdue},undated?{label:"Not dated",value:undated}:{label:"Upcoming",value:counts.upcoming}]} href={userId?"/keeper?workflow=schedule":"/account/login"} action={userId?!dated&&counts&&binIds?.length?"Set up":"Schedule":"Sign in"}/>;
 return <section className={styles.summaryWidget} aria-label="Care Schedule">
  <div className={styles.summaryWidgetHeading}><h2>Care Schedule</h2><PodscapeLineIcon name="calendar"/></div>
  {!userId?<p><Link href="/account/login">Sign in</Link> to see your colony care.</p>:binIds===null?<p>Colony records are unavailable. <Link href="/keeper">Open Manager →</Link></p>:!counts?<p>Loading saved schedules…</p>:!binIds.length?<p><Link href="/keeper/new">Add your first bin →</Link></p>:<>
  <div className={styles.summaryWidgetGrid}>{[{name:"Due today",value:counts.due},{name:"Overdue",value:counts.overdue},{name:"Upcoming",value:counts.upcoming},{name:"Not dated",value:counts.unscheduled+counts.awaiting}].map(item=><Link href="/keeper?workflow=schedule" key={item.name}><strong>{item.value}</strong><small>{item.name}</small></Link>)}</div>
  <p className={styles.summaryWidgetNote}>{counts.awaiting?`${counts.awaiting} awaiting a first misting. `:""}Based on misting schedules saved on this device. <Link href="/keeper?workflow=schedule">Open schedule →</Link></p></>}
 </section>;
}
