"use client";
import Link from "next/link";
import {WidgetMetric,type WidgetSize} from "./WidgetGrid";
import type {ManagerBin,ManagerEvent} from "./ManagerCareWidgets";
import styles from "@/app/keeper/page.module.css";
export function ColonyRecordSummary({mode,bins,events,available,size}:{mode:"breeding"|"population";bins:ManagerBin[];events:ManagerEvent[];available:boolean;size:WidgetSize}){
 const ids=new Set(bins.map(b=>b.id));
 const changes=events.filter(e=>ids.has(e.enclosureId)&&e.quantityChange!==null&&e.quantityChange!==0);
 const net=changes.reduce((sum,e)=>sum+(e.quantityChange??0),0);
 const breeding=bins.filter(b=>b.breeding==="active"||b.breeding==="observed");
 const title=mode==="breeding"?"Breeding Watch":"Population Trends";
 const metrics=mode==="breeding"?[{label:"Breeding reported",value:breeding.length},{label:"Status recorded",value:bins.filter(b=>b.breeding!=="unknown").length}]:[{label:"Recorded pods",value:bins.reduce((sum,b)=>sum+b.quantity,0)},{label:"Net change in recent logs",value:available&&changes.length?(net>0?"+":"")+net:"—"}];
 if(size!=="large")return <WidgetMetric title={title} icon={mode==="breeding"?"leaf":"community"} metrics={size==="small"?[metrics[mode==="population"?1:0]]:metrics}/>;
 return <section className={styles.managerModule} aria-label={title}><header><h2>{title}</h2></header><div className={styles.managerInsightGrid}>{metrics.map(m=><div key={m.label}><strong>{m.value}</strong><span>{m.label}</span></div>)}</div><div className={styles.managerModuleList}>{mode==="breeding"?breeding.slice(0,4).map(b=><Link key={b.id} href={"/keeper/"+b.id}><span><strong>{b.displayName}</strong><small>{b.breeding==="active"?"Active breeding":"Breeding observed"}</small></span></Link>):available?changes.slice(0,4).map(e=><Link key={e.id} href={"/keeper/"+e.enclosureId+"/history"}><span><strong>{e.enclosureName}</strong><small>{e.createdAt.slice(0,10)}</small></span><em>{(e.quantityChange??0)>0?"+":""}{e.quantityChange}</em></Link>):null}</div><p className={styles.managerModuleFine}>{mode==="breeding"?"Based on saved breeding status, not automatic observations.":!available?"Recent logs unavailable.":"Based on available recent logs, not a complete historical trend or estimated growth."}</p></section>
}
