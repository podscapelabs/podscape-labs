"use client";
import {managerWidgetNames} from "./workspace-widget-labels";


import {useEffect,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {WidgetMetric,type WidgetSize} from "./WidgetGrid";
import {CARE_SCHEDULE_CHANGED,parseCareReminder,careDaysUntil,type CareReminder} from "@/lib/care-schedule-date";
import styles from "@/app/keeper/page.module.css";

export type ManagerBin={id:string;name:string;label:string;species:string;displayName:string;scientificName:string;binDetail:string;quantity:number;status:string;breeding:string;createdAt:string;updatedAt:string};
export type ManagerEvent={id:string;enclosureId:string;enclosureName:string;kind:string;note:string;createdAt:string;quantityChange:number|null};
type Reminder=CareReminder;
type DueBin=ManagerBin&{days:number|null;intervalDays:number|null};
function careDue(bin:ManagerBin,reminder:Reminder|undefined,now:Date):DueBin{
 return {...bin,intervalDays:reminder?.intervalDays??null,days:careDaysUntil(reminder,now)};
}
function dueLabel(days:number|null){return days===null?"Set schedule":days<0?`${Math.abs(days)}d overdue`:days===0?"Due today":`In ${days}d`;}
export function careActivityLabel(kind:string){return ({feeding:"Feeding",maintenance:"Maintenance",breeding:"Breeding",observation:"Observation",inventory:"Population update"} as Record<string,string>)[kind]||kind.replaceAll("-"," ").replace(/^./,letter=>letter.toUpperCase())}
export function colonyBreedingLabel(status:string){return ({unknown:"Not recorded","not-observed":"Not observed",observed:"Breeding observed",active:"Actively breeding",none:"None observed"} as Record<string,string>)[status]||status.replaceAll("-"," ").replace(/^./,letter=>letter.toUpperCase())}
function displayDate(iso:string){const date=new Date(iso);return Number.isNaN(date.getTime())?"Date unavailable":date.toLocaleDateString(undefined,{month:"short",day:"numeric"});}

export function ManagerCareOverview({bins,onCare,onSchedule,size="large"}:{size?:WidgetSize;bins:ManagerBin[];onCare:(id:string)=>void;onSchedule:()=>void}){
 const [reminders,setReminders]=useState<Record<string,Reminder>>({});
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{
  const refresh=()=>{const next:Record<string,Reminder>={};
  for(const bin of bins)try{
   const record=parseCareReminder(JSON.parse(localStorage.getItem("podscape-keeper-reminder-"+bin.id)||"null"));
   if(record)next[bin.id]=record;
  }catch{}
  setReminders(next);setLoaded(true);};
  refresh();window.addEventListener(CARE_SCHEDULE_CHANGED,refresh);window.addEventListener("focus",refresh);window.addEventListener("storage",refresh);const timer=window.setInterval(refresh,60000);
  return ()=>{window.removeEventListener(CARE_SCHEDULE_CHANGED,refresh);window.removeEventListener("focus",refresh);window.removeEventListener("storage",refresh);window.clearInterval(timer)};
 },[bins]);
 const now=new Date();
 const scheduled=bins.map(bin=>careDue(bin,reminders[bin.id],now));
 const due=scheduled.filter(bin=>bin.days!==null&&bin.days<=0).sort((a,b)=>(a.days??0)-(b.days??0));
 const unconfigured=scheduled.filter(bin=>bin.intervalDays===null||bin.days===null);
 const configured=scheduled.length-unconfigured.length;
 if(size!=="large")return <WidgetMetric title="Care Due" icon="calendar" tone={due.length?"attention":"neutral"} metrics={!loaded?[{label:"Loading",value:"—"}]:!bins.length?[{label:"Active bins",value:0}]:!configured?[{label:"No schedule set",value:unconfigured.length}]:size==="small"?[{label:"Scheduled bins need care",value:due.length}]:[{label:"Due today",value:due.filter(bin=>bin.days===0).length},{label:"Overdue",value:due.filter(bin=>(bin.days??0)<0).length},unconfigured.length?{label:"Not scheduled",value:unconfigured.length}:{label:"Upcoming",value:configured-due.length}]} onAction={onSchedule} action={loaded&&bins.length&&!configured?"Set up":"Schedule"}/>;
 return <section className={styles.managerModule} aria-label="Care Due">
  <header><div><h2>Care Due</h2></div><button type="button" className={styles.managerTextButton} onClick={onSchedule}>Schedule →</button></header>
  {!bins.length?<div className={styles.managerAttentionEmpty}><p>Add a colony to start organizing care.</p><Link href="/keeper/new">Add first bin →</Link></div>
   :!loaded?<p className={styles.managerModuleEmpty}>Loading saved schedules…</p>
   :due.length?<div className={styles.managerAttention}>
     <div className={styles.managerAttentionCount}><strong>{due.length}</strong><span>{due.length===1?"bin needs attention":"bins need attention"}</span></div>
     <div className={styles.managerModuleList}>{due.slice(0,3).map(bin=><div className={styles.managerDueRow} key={bin.id}><Link href={"/keeper/"+bin.id}><span><strong>{bin.displayName}</strong><small>{bin.scientificName}</small><small>{[bin.binDetail,dueLabel(bin.days)].filter(Boolean).join(" · ")}</small></span></Link><button type="button" className={styles.managerCareButton} onClick={()=>onCare(bin.id)} aria-label={"Log care for "+bin.displayName}><PodscapeLineIcon name="droplet"/> Care</button></div>)}</div>
     <button type="button" className={styles.managerAttentionAction} onClick={onSchedule}>{due.length>3?`View all ${due.length} due bins →`:"Open care schedule →"}</button>
    </div>
   :<div className={styles.managerAttentionEmpty}><strong>{configured>0?"All scheduled care is up to date":"Your care schedule is ready to set up"}</strong><p>{configured>0?"Nothing is currently due.":"Build your own care routine, at your pace."}</p><button type="button" className={styles.managerTextButton} onClick={onSchedule}>{configured>0?"View care schedule →":"Set up schedules →"}</button></div>}
  {loaded&&unconfigured.length>0&&configured>0?<p className={styles.managerModuleFine}>{unconfigured.length} bins have no schedule set · Scheduling is optional</p>:null}
  <p className={styles.managerModuleFine}>Schedules saved on this device · Not automatic reminders or care advice.</p>
 </section>;
}

export function ManagerActivityFeed({events,available=true,size="large"}:{events:ManagerEvent[];available?:boolean;size?:WidgetSize}){
 if(size!=="large")return <WidgetMetric title="Recent Care" icon="note" metrics={available&&events.length?events.slice(0,1).map(event=>({label:event.enclosureName,value:careActivityLabel(event.kind)})):[{label:available?"No recent logs":"Unavailable",value:"—"}]} href="/keeper?view=history" action="History"/>;
 return <section className={styles.managerModule} aria-label={managerWidgetNames.activity}>
  <header><div><h2>{managerWidgetNames.activity}</h2></div><Link href="/keeper?view=history">View activity →</Link></header>
  {!available?<p className={styles.managerModuleEmpty}>Recent activity is not available right now. Your existing logs are unchanged.</p>
   :events.length?<div className={styles.managerModuleList}>{events.slice(0,5).map(event=><Link key={event.id} href={"/keeper/"+event.enclosureId+"/history"}><span><strong>{careActivityLabel(event.kind)}</strong><small>{event.enclosureName}{event.note?" · "+event.note:""}</small></span><em>{displayDate(event.createdAt)}</em></Link>)}</div>
   :<p className={styles.managerModuleEmpty}>No care logs yet. Scan a bin or open an enclosure to record your first activity.</p>}
 </section>;
}

export function ManagerInsights({bins,events,available=true,size="large"}:{bins:ManagerBin[];events:ManagerEvent[];available?:boolean;size?:WidgetSize}){
 const breeding=bins.filter(bin=>bin.breeding&&bin.breeding!=="unknown"&&bin.breeding!=="none"&&bin.breeding!=="not-observed").length;
 const records=events.filter(event=>event.quantityChange!==null&&event.quantityChange!==0).length;
 const knownBreeding=bins.filter(bin=>bin.breeding&&bin.breeding!=="unknown").length;
 const zeroCount=bins.filter(bin=>bin.quantity===0).length;
 if(size!=="large")return <WidgetMetric title="Colony Insights" icon="leaf" metrics={[{label:"Breeding reported",value:breeding},...(size==="medium"?[{label:"Population changes",value:available?records:"—"},{label:"Zero recorded",value:zeroCount}]:[])]} href="/keeper?view=colonies" action="Colonies"/>;
 return <section className={styles.managerModule} aria-label={managerWidgetNames.insights}>
  <header><div><h2>{managerWidgetNames.insights}</h2></div><Link href="/keeper?view=colonies">Explore bins →</Link></header>
  <div className={styles.managerInsightGrid}>
   <div><strong>{breeding}</strong><span>Bins with breeding reported</span></div>
   <div><strong>{available?records:"—"}</strong><span>Population changes in recent logs</span></div>
   <div><strong>{zeroCount}</strong><span>Bins with zero recorded pods</span></div>
  </div>
  <p className={styles.managerModuleFine}>Breeding status recorded for {knownBreeding} of {bins.length} bins. Based on saved records, not automatic population or health estimates.</p>
 </section>;
}
