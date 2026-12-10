"use client";
import {useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetMetric,WidgetBulletin} from "@/components/WidgetGrid";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {keeperPrestige,MOLT_EXP} from "@/lib/achievement-engine/prestige";
import styles from "@/app/shop/shop-home.module.css";
import accountStyles from "./account-dashboard.module.css";
export default function AccountPortal({scope,name,joined,exp,confirmed,owner,notification,preferences,personal,security,shipping,signout,appearance,view,query,verified}:{scope:string;name:string;joined:string;exp:number;confirmed:boolean;owner:boolean;notification:string|null;preferences:ReactNode;personal:ReactNode;security:ReactNode;shipping:ReactNode;signout:ReactNode;appearance:ReactNode;view:string;query:string;verified:boolean}){
 const shortcuts:PortalShortcut[]=[
 {id:"alerts",label:"Alerts",icon:"menu",href:"/account/notifications"},
 {id:"settings",label:"Settings",icon:"menu",href:"/account?view=preferences"},
 {id:"profile",label:"Profile",icon:"community",href:"/account?view=personal"},
 {id:"shipping",label:"Shipping",icon:"shop",href:"/account?view=shipping"},
 {id:"security",label:"Security",icon:"check",href:"/account?view=security"},
 {id:"progress",label:"Progress",icon:"achievement",href:"/account/progress"},
 {id:"layout",label:"Layout",icon:"grid",href:"/app?onboarding=1"},
 {id:"home",label:"Home",icon:"home",href:"/app"},
 ...(owner?[{id:"owner",label:"Owner Tools",icon:"manager" as const,href:"/account/owner-tools"}]:[])];
 const p=keeperPrestige(exp),start=100*(p.level-1)**2,end=p.level===50?MOLT_EXP:100*p.level**2;
 const [showcase,setShowcase]=useState(0);
 useEffect(()=>{try{const v=JSON.parse(localStorage.getItem("podscape-achievement-showcase:"+scope)||"[]");setShowcase(Array.isArray(v)?v.length:0)}catch{setShowcase(0)}},[scope]);
 const widgets:PortalGridWidget[]=[
 {id:"level",title:"Keeper Level",icon:"achievement",render:size=><WidgetMetric title="Keeper Level" icon="achievement" metrics={[{label:"Level",value:p.level}]} progress={size==="small"?undefined:{value:p.cycleExp-start,max:end-start,label:Math.max(0,end-p.cycleExp).toLocaleString("en-CA")+" EXP to next "+(p.level===50?"Molt":"level")}}/>},
 {id:"experience",title:"Lifetime EXP",icon:"arrow-up",render:()=> <WidgetMetric title="Lifetime EXP" icon="arrow-up" metrics={[{label:"EXP earned",value:exp}]}/>},
 {id:"member",title:"Member Since",icon:"calendar",render:()=> <WidgetMetric title="Member Since" icon="calendar" metrics={[{label:"Joined",value:joined}]}/>},
 {id:"profile",title:"Profile Summary",icon:"community",render:()=> <WidgetMetric title="Profile Summary" icon="community" metrics={[{label:"Username",value:name}]}/>},
 {id:"security",title:"Account Security",icon:"check",render:()=> <WidgetMetric title="Account Security" icon="check" metrics={[{label:"Email",value:confirmed?"Verified":"Unverified"}]}/>},
 {id:"notifications",title:"Recent Notifications",icon:"menu",render:()=> <WidgetBulletin title="Recent Notifications" icon="menu" headline={notification??"No recent updates"} href="/account/notifications" action="View"/>},
 {id:"showcase",title:"Achievement Showcase",icon:"trophy",render:size=> <WidgetBulletin description={size==="large"?"Curate your favourite earned achievements in My Progress.":undefined} title="Achievement Showcase" icon="trophy" headline={showcase?showcase+" selected badges":"Choose your badges"} href="/account/progress" action="View"/>},
 {id:"appearance",title:"Appearance & Theme",icon:"creative",render:size=>size==="large"?<WidgetMetric title="Appearance & Theme" icon="creative" metrics={[]}>{appearance}</WidgetMetric>:<WidgetBulletin title="Appearance & Theme" icon="creative" headline="Personalize your space" description={size==="medium"?"Choose your theme and appearance preferences.":undefined} href="/account?view=preferences" action="Settings"/>}
 ];
 const results=shortcuts.filter(s=>(s.label+" "+s.id+(({settings:" appearance theme currency installation",profile:" username email password security sign out",alerts:" notifications inbox",progress:" achievements exp level",layout:" onboarding starter"} as Record<string,string>)[s.id]??"")).toLowerCase().includes(query.toLowerCase()));
 return <main className={styles.page}><div className={styles.wrap}><PortalShell title="My Account" icon="community" description="Manage your personal information, security and preferences." search={<form className={styles.search} data-portal-search-field action="/account" method="get" role="search"><PodscapeLineIcon name="search"/><input name="q" type="search" aria-label="Search account" placeholder="Search your account…" defaultValue={query} maxLength={100}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="account" scope={scope} label="Account shortcuts" defaults={shortcuts.slice(0,6).map(s=>s.id)} features={shortcuts}/>}/>
 {verified?<p role="status">Email confirmed. Welcome to PodScape.</p>:null}
 {view||query?<div className={styles.shopBrowse}><section className={styles.shopPanel}><div className={styles.panelTitle}><h2>{view==="preferences"?"Preferences":view==="personal"?"Personal Information":view==="security"?"Account Security":view==="shipping"?"Shipping Information":"Account search"}</h2><Link href="/account">Done</Link></div>{view==="preferences"?preferences:view==="personal"?personal:view==="security"?security:view==="shipping"?shipping:results.length?results.map(s=><p key={s.id}><Link href={s.href!}>{s.label} →</Link></p>):<p>No matching account sections.</p>}</section></div>:<><section className={accountStyles.accountSummary}><div className={accountStyles.accountSummaryTop}><div><h2>{name}</h2><p>Member since {joined} · {confirmed?"Email verified":"Email not verified"}</p></div></div></section><nav className={accountStyles.accountActions} aria-label="Account settings">{[{label:"Personal information",detail:"Username and email",href:"/account?view=personal",icon:"community" as const},{label:"Preferences",detail:"Currency, appearance and notifications",href:"/account?view=preferences",icon:"creative" as const},{label:"Account security",detail:"Password and email verification",href:"/account?view=security",icon:"check" as const},{label:"Shipping information",detail:"Manage your private saved address",href:"/account?view=shipping",icon:"shop" as const},{label:"Inbox",detail:"Your notifications",href:"/account/notifications",icon:"note" as const},{label:"My Progress",detail:"Achievements and keeper level",href:"/account/progress",icon:"trophy" as const}].map(item=><Link key={item.href} href={item.href}><span><PodscapeLineIcon name={item.icon}/></span><strong>{item.label}</strong><small>{item.detail}</small><b aria-hidden="true">→</b></Link>)}</nav><PortalWidgetWorkspace portal="account" title="Account widgets" scope={scope} defaults={["profile","security"]} widgets={widgets}/><div className={accountStyles.panel}>{signout}</div></>}
 </div></main>;
}
