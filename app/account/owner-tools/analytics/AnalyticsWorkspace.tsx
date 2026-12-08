"use client";
import {useState,type ReactNode} from "react";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import {PortalInlinePanel} from "@/components/PortalInlinePanel";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import shell from "@/components/PortalShell.module.css";
import {InteractiveWidgetPanel} from "@/components/InteractiveWidgets";
import {WidgetMetric} from "@/components/WidgetGrid";
import type {PodscapeIconName} from "@/components/PodscapeLineIcon";
type Metric={id:string;title:string;icon:PodscapeIconName;group:string;value:number|null;note:string};
import {PortalWidgetWorkspace} from "@/components/PortalWidgetWorkspace";
export function AnalyticsWorkspace({scope,accounts,keeper,growth,operations,metricData,online}:{scope:string;metricData:Metric[];online:ReactNode;accounts:ReactNode;keeper:ReactNode;growth:ReactNode;operations:ReactNode}){
 const [query,setQuery]=useState("");
 const [panel,setPanel]=useState<string|null>(null);
 const sections=[{id:"accounts",label:"Accounts",icon:"community" as const,body:accounts,ids:["registered","confirmed","weekly","monthly"]},{id:"keeper",label:"Keeper community",icon:"leaf" as const,body:keeper,ids:["isopods","springtails","population","bins"]},{id:"growth",label:"Growth",icon:"calendar" as const,body:growth,ids:["weekly","monthly","daily"]},{id:"operations",label:"Activity",icon:"check" as const,body:operations,ids:["logs","recentLogs","profiles","testers"]}];
 const selected=sections.find(s=>s.id===panel);
 const summary=(id:string,size:"small"|"medium"|"large")=>{const s=sections.find(s=>s.id===id)!;return size==="large"?s.body:<WidgetMetric title={s.label} icon={s.icon} metrics={s.ids.slice(0,size==="small"?1:2).flatMap(id=>{const m=metricData.find(m=>m.id===id);return m?[{label:m.title,value:m.value===null?"—":m.value.toLocaleString("en-CA")}]:[]})} onAction={()=>setPanel(id)} action="Details"/>};
 return <><PortalShell title="Analytics" icon="community" description="Private platform and keeper community insights" search={<form className={shell.searchField} onSubmit={e=>{e.preventDefault();setPanel("search")}}><PodscapeLineIcon name="search"/><input type="search" aria-label="Search analytics" placeholder="Search analytics…" value={query} onChange={e=>setQuery(e.target.value)}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="analytics" scope={scope} label="Analytics shortcuts" defaults={sections.map(s=>s.id)} features={sections.map(s=>({id:s.id,label:s.label,icon:s.icon,onClick:()=>setPanel(s.id)}))}/>}/>{panel?<PortalInlinePanel title={selected?.label||"Search analytics"} onClose={()=>setPanel(null)}>{selected?selected.body:metricData.filter(m=>(m.title+" "+m.group+" "+m.note).toLowerCase().includes(query.toLowerCase())).map(m=><p key={m.id}><strong>{m.title}</strong> · {m.value===null?"—":m.value.toLocaleString("en-CA")}{m.id==="confirmation"&&m.value!==null?"%":""}</p>)}</PortalInlinePanel>:null}<PortalWidgetWorkspace portal="analytics" title="Analytics" scope={scope} defaults={["accounts","keeper","growth","operations"]} widgets={[
 ...metricData.map(m=>({id:m.id,title:m.title,icon:m.icon,group:m.group,description:m.note,render:(size:"small"|"medium"|"large")=><WidgetMetric title={m.title} icon={m.icon} metrics={[{label:m.title,value:m.value===null?"—":m.value.toLocaleString("en-CA")+(m.id==="confirmation"?"%":"")}]} note={size==="small"?undefined:m.note}/>})),
 {id:"online",title:"Online now",icon:"community",group:"Growth",render:size=><InteractiveWidgetPanel title="Online now" icon="community">{online}{size!=="small"?<small>Approximate connected browser sessions, not unique members.</small>:null}</InteractiveWidgetPanel>},
 {id:"accounts",title:"Account overview",icon:"community",render:size=>summary("accounts",size)},
 {id:"keeper",title:"Keeper community",icon:"leaf",render:size=>summary("keeper",size)},
 {id:"growth",title:"Online presence and registrations",icon:"calendar",render:size=>summary("growth",size)},
 {id:"operations",title:"Community and access",icon:"check",render:size=>summary("operations",size)}
 ]}/></>
}
