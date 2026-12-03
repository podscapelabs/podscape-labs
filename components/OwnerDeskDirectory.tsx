"use client";
import type {ReactNode} from "react";
import {PortalShell} from "./PortalShell";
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
export function OwnerDeskDirectory({shortcuts,actions}:{shortcuts?:ReactNode;actions?:ReactNode}={}){
 const [query,setQuery]=useState("");
 const [group,setGroup]=useState<Group>("all");
 const term=query.trim().toLowerCase();
 const directory=[...ownerDesks,...ownerOperations.filter(item=>item.href!=="/keeper").map(item=>({...item,label:"Operations"}))];
 const desks=directory.filter(d=>
  (group==="all"||(groupByHref[d.href]||"operations")===group)&&
  (!term||[d.title,d.label,d.description].join(" ").toLowerCase().includes(term))
 );
 const search=<form className={shellStyles.searchField} role="search" aria-label="Search studio desks" onSubmit={e=>{e.preventDefault();document.getElementById("owner-desks")?.scrollIntoView({block:"start"});}}><PodscapeLineIcon name="search"/><input id="owner-desk-search" type="search" aria-label="Find a desk" value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim())setGroup("all");}} placeholder="Find a desk…" autoComplete="off"/><button type="submit" aria-label="Show matching desks"><PodscapeLineIcon name="arrow-right"/></button></form>;
 return <>{shortcuts?<PortalShell title="Owner Studio" icon="grid" description="Manage content, feedback and operations." search={search} shortcuts={shortcuts} actions={actions}/>:null}<section id="owner-desks" className={styles.directory} aria-labelledby="owner-directory-title">
  <div className={styles.sectionHeading}><div><h2 id="owner-directory-title">Studio desks</h2></div><span role="status" aria-live="polite" className={styles.sectionHint}>{desks.length} of {directory.length}</span></div>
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
 </section></>;
}
