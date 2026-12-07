"use client";
import type {ReactNode} from "react";
import {PortalWidgetWorkspace} from "@/components/PortalWidgetWorkspace";
export function AnalyticsWorkspace({scope,accounts,keeper,growth,operations}:{scope:string;accounts:ReactNode;keeper:ReactNode;growth:ReactNode;operations:ReactNode}){
 return <PortalWidgetWorkspace portal="analytics" title="Analytics" scope={scope} defaults={["accounts","keeper","growth","operations"]} widgets={[
 {id:"accounts",title:"Account overview",icon:"community",render:()=>accounts},
 {id:"keeper",title:"Keeper community",icon:"leaf",render:()=>keeper},
 {id:"growth",title:"Online presence and registrations",icon:"calendar",render:()=>growth},
 {id:"operations",title:"Community and access",icon:"check",render:()=>operations}
 ]}/>
}
