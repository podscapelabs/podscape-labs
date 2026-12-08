"use client";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetMetric,WidgetBulletin} from "@/components/WidgetGrid";

const shortcuts:PortalShortcut[]=[
 {id:"library",label:"Library",icon:"book",href:"/account/progress#achievement-library"},
 {id:"index",label:"Index",icon:"leaf",href:"/ledger"},
 {id:"keeper",label:"Colonies",icon:"manager",href:"/keeper"},
 {id:"games",label:"Fun Zone",icon:"gamepad",href:"/fun-zone"},
 {id:"home",label:"Home",icon:"home",href:"/app"},
 {id:"community",label:"Community",icon:"community",href:"/community"}
];
export default function AchievementPortal({scope,exp,level,count,recent}:{scope:string;exp:number;level:number;count:number;recent:{title:string;description:string}|null}){
 const start=100*(level-1)**2,end=100*level**2;
 const widgets:PortalGridWidget[]=[
 {id:"level",title:"Keeper Level",icon:"achievement",render:size=><WidgetMetric title="Keeper Level" icon="achievement" metrics={[{label:"Level",value:level}]} progress={size==="small"?undefined:{value:exp-start,max:end-start,label:(Math.max(0,end-exp)).toLocaleString("en-CA")+" EXP to next level"}}/>},
 {id:"experience",title:"Lifetime EXP",icon:"arrow-up",render:()=> <WidgetMetric title="Lifetime EXP" icon="arrow-up" metrics={[{label:"EXP earned",value:exp}]}/>},
 {id:"unlocks",title:"Achievement Count",icon:"trophy",render:()=> <WidgetMetric title="Achievement Count" icon="trophy" metrics={[{label:"Unlocked",value:count}]}/>},
 {id:"recent",title:"Recent Unlocks",icon:"calendar",render:size=><WidgetBulletin title="Recent Unlocks" icon="calendar" headline={recent?.title??"Your journey begins"} description={size==="large"?recent?.description:undefined} href="/account/progress#achievement-library" action="View achievements"/>}
 ];
 return <section aria-label="Achievement portal"><PortalShell title="Achievements" icon="achievement" description="Your keeping journey, one milestone at a time." shortcuts={<PortalShortcutDock portal="achievements" scope={scope} label="Achievement shortcuts" defaults={shortcuts.map(s=>s.id)} features={shortcuts}/>}/><PortalWidgetWorkspace portal="achievements" title="Achievements" scope={scope} defaults={["level","experience","unlocks","recent"]} widgets={widgets}/></section>;
}
