"use client";
import type {ReactNode} from "react";
import {InteractiveWidgetPanel} from "@/components/InteractiveWidgets";
import {WidgetMetric} from "@/components/WidgetGrid";
import type {PodscapeIconName} from "@/components/PodscapeLineIcon";
type Metric={id:string;title:string;icon:PodscapeIconName;group:string;value:number|null;note:string};
import {PortalWidgetWorkspace} from "@/components/PortalWidgetWorkspace";
export function AnalyticsWorkspace({scope,accounts,keeper,growth,operations,metricData,online}:{scope:string;metricData:Metric[];online:ReactNode;accounts:ReactNode;keeper:ReactNode;growth:ReactNode;operations:ReactNode}){
 return <PortalWidgetWorkspace portal="analytics" title="Analytics" scope={scope} defaults={["accounts","keeper","growth","operations"]} widgets={[
 ...metricData.map(m=>({id:m.id,title:m.title,icon:m.icon,group:m.group,description:m.note,render:(size:"small"|"medium"|"large")=><WidgetMetric title={m.title} icon={m.icon} metrics={[{label:m.title,value:m.value===null?"—":m.value.toLocaleString("en-CA")+(m.id==="confirmation"?"%":"")}]} note={size==="small"?undefined:m.note}/>})),
 {id:"online",title:"Online now",icon:"community",group:"Growth",render:size=><InteractiveWidgetPanel title="Online now" icon="community">{online}{size!=="small"?<small>Approximate connected browser sessions, not unique members.</small>:null}</InteractiveWidgetPanel>},
 {id:"accounts",title:"Account overview",icon:"community",render:()=>accounts},
 {id:"keeper",title:"Keeper community",icon:"leaf",render:()=>keeper},
 {id:"growth",title:"Online presence and registrations",icon:"calendar",render:()=>growth},
 {id:"operations",title:"Community and access",icon:"check",render:()=>operations}
 ]}/>
}
