"use client";
import type {ReactNode} from "react";
import {PortalShell} from "./PortalShell";
import {PortalWidgetWorkspace,type PortalGridWidget} from "./PortalWidgetWorkspace";
import {OwnerThemeRestoreButton} from "./OwnerThemeRestoreButton";
import {TestAchievementButton} from "./TestAchievementButton";
import {MilestoneWidget,RegistrationTrendWidget} from "./InteractiveWidgets";
import {WidgetMetric,WidgetBulletin} from "./WidgetGrid";
import toolStyles from "./InteractiveWidgets.module.css";
import shellStyles from "./PortalShell.module.css";
import {useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {ownerDesks,ownerOperations} from "@/data/owner-desks";
import styles from "@/app/account/owner-tools/page.module.css";

type Group="all"|"content"|"community"|"commerce"|"games"|"operations";
const groups=[
 {id:"all" as Group,label:"All desks"},
 {id:"content" as Group,label:"Content"},
 {id:"community" as Group,label:"Community"},
 {id:"commerce" as Group,label:"Commerce"},
 {id:"games" as Group,label:"Games"},
 {id:"operations" as Group,label:"Operations"},
];
const groupByHref:Record<string,Exclude<Group,"all">>={
 "/account/owner-tools/species-requests":"community",
 "/admin/feedback":"community",
 "/admin/photo-contributions":"community",
 "/admin/spotlight":"content",
 "/admin/updates":"content",
 "/admin/species":"content",
 "/admin/guides":"content",
 "/admin/lab":"content",
 "/admin/products":"commerce",
 "/admin/vendors":"commerce",
 "/admin/puzzle-desk":"games",
 "/admin/podbound":"games",
};
type Summary={registrations:{day:string;count:number}[];isopods:number|null;springtails:number|null;bins:number|null;keepers:number|null;accounts:number|null;new7d:number|null;logs:number|null;recentLogs:number|null;collection:number|null;wishlist:number|null};
export function OwnerDeskDirectory({shortcuts,actions,scope="owner",summary}:{shortcuts?:ReactNode;actions?:ReactNode;scope?:string;summary?:Summary}={}){
 const [query,setQuery]=useState("");
 const [group,setGroup]=useState<Group>("all");
 const term=query.trim().toLowerCase();
 const directory=[...ownerDesks,...ownerOperations.filter(item=>item.href!=="/keeper").map(item=>({...item,label:"Operations"}))];
 const deskWidgets:PortalGridWidget[]=directory.map(d=>({id:"desk:"+d.href,title:d.title,description:d.description,group:groups.find(g=>g.id===(groupByHref[d.href]||"operations"))?.label||"Desks",icon:d.icon,render:size=><WidgetBulletin title={d.title} icon={d.icon} headline={d.description} label={size==="medium"?d.label:undefined} href={d.href} action="Open"/>}));
 const qaWidgets:PortalGridWidget[]=[{id:"themeQA",title:"Theme Tester",icon:"creative",render:()=> <section className={toolStyles.panel}><header><h2>Theme Tester</h2><PodscapeLineIcon name="creative"/></header><small>Show the floating five-theme switcher.</small><OwnerThemeRestoreButton/></section>},{id:"achievementQA",title:"Achievement Preview",icon:"achievement",render:()=> <section className={toolStyles.panel}><header><h2>Achievement Preview</h2><PodscapeLineIcon name="achievement"/></header><small>Visual tests only; no EXP or achievements are awarded.</small><TestAchievementButton/></section>}];
 const defaults=["myDesks","registrations","community","activity","collection"];
 const desks=directory.filter(d=>
  (group==="all"||(groupByHref[d.href]||"operations")===group)&&
  (!term||[d.title,d.label,d.description].join(" ").toLowerCase().includes(term))
 );
 const search=<form className={shellStyles.searchField} role="search" aria-label="Search studio desks" onSubmit={e=>{e.preventDefault();document.getElementById("owner-desks")?.scrollIntoView({block:"start"});}}><PodscapeLineIcon name="search"/><input id="owner-desk-search" type="search" aria-label="Find a desk" value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim())setGroup("all");}} placeholder="Find a desk…" autoComplete="off"/><button type="submit" aria-label="Show matching desks"><PodscapeLineIcon name="arrow-right"/></button></form>;
 return <>{shortcuts?<PortalShell title="Desk Space" icon="grid" description="Manage content, feedback and operations." search={search} shortcuts={shortcuts} actions={actions}/>:null}{shortcuts&&!term&&summary?<PortalWidgetWorkspace portal="owner-studio" title="Desk Space" scope={scope} defaults={defaults} introducedDefaults={defaults} widgets={[
 {id:"myDesks",title:"My Desks",icon:"grid",render:size=><section className={toolStyles.panel}><header><h2>My Desks</h2><PodscapeLineIcon name="grid"/></header>{size==="small"?<strong>{directory.length} desks</strong>:directory.slice(0,size==="medium"?3:6).map(d=><Link className={toolStyles.deskLink} key={d.href} href={d.href}><PodscapeLineIcon name={d.icon}/> {d.title}</Link>)}<button type="button" onClick={()=>document.getElementById("owner-desks")?.scrollIntoView({block:"start"})}>All desks →</button></section>},
 ...deskWidgets,
 ...qaWidgets,
 {id:"registrations",title:"Registration Trend",icon:"community",render:size=><RegistrationTrendWidget days={summary.registrations} total={summary.new7d} size={size}/>},
 {id:"milestone",title:"Share a Milestone",icon:"community",render:size=><MilestoneWidget summary={summary} size={size}/>},
 {id:"community",title:"Keeper Community",icon:"leaf",render:size=><WidgetMetric title="Keeper Community" icon="leaf" metrics={[{label:"Recorded isopods",value:summary.isopods??"—"},...(size!=="small"?[{label:"Springtails",value:summary.springtails??"—"},{label:"Active bins",value:summary.bins??"—"}]:[]),...(size==="large"?[{label:"Keeper accounts",value:summary.keepers??"—"}]:[])]} href="/account/owner-tools/analytics" action="Analytics" note={size==="large"?"Keeper-entered counts, including owner and test records.":undefined}/>},
 {id:"activity",title:"Community Activity",icon:"community",render:size=><WidgetMetric title="Community Activity" icon="community" metrics={[{label:"Registered accounts",value:summary.accounts??"—"},...(size!=="small"?[{label:"New in 7 days",value:summary.new7d??"—"},{label:"Keeper logs",value:summary.logs??"—"}]:[]),...(size==="large"?[{label:"Logs in 30 days",value:summary.recentLogs??"—"}]:[])]} href="/account/owner-tools/analytics" action="Analytics"/>},
 {id:"collection",title:"Community Collections",icon:"bookmark",render:size=><WidgetMetric title="Community Collections" icon="bookmark" metrics={[{label:"Collection entries",value:summary.collection??"—"},...(size!=="small"?[{label:"Wishlist entries",value:summary.wishlist??"—"}]:[]),...(size==="large"?[{label:"Total saved entries",value:summary.collection!==null&&summary.wishlist!==null?summary.collection+summary.wishlist:"—"}]:[])]} href="/account/owner-tools/analytics" action="Analytics" note={size==="large"?"Entries across all accounts, not unique species.":undefined}/>}
 ]}/>:null}{<section id="owner-desks" className={styles.directory} aria-labelledby="owner-directory-title">
  <div className={styles.sectionHeading}><div><h2 id="owner-directory-title">All desks</h2></div><span role="status" aria-live="polite" className={styles.sectionHint}>{desks.length} of {directory.length}</span></div>
  <div className={styles.directoryTools}>
   {!shortcuts?search:null}
   <div className={styles.filters} role="group" aria-label="Filter desks by workstream">
    {groups.map(item=><button key={item.id} type="button" aria-pressed={group===item.id} onClick={()=>setGroup(item.id)}>{item.label}</button>)}
   </div>
  </div>
  <div className={styles.grid}>
   {desks.map(desk=><Link className={styles.card} href={desk.href} key={desk.href}>
     <span className={styles.symbol} aria-hidden="true"><PodscapeLineIcon name={desk.icon}/></span>
     <span className={styles.copy}><small>{desk.label}</small><strong>{desk.title}</strong><span>{desk.description}</span></span>
     <PodscapeLineIcon name="arrow-right"/>
   </Link>)}
  </div>
  {!desks.length?<div className={styles.noResults}><strong>No matching desks</strong><p>Try another search or choose All desks.</p><button type="button" onClick={()=>{setQuery("");setGroup("all")}}>Show all desks</button></div>:null}
 </section>}</>;
}
