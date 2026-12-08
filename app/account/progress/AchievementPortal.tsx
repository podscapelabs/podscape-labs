"use client";
import {keeperPrestige,MOLT_EXP} from "@/lib/achievement-engine/prestige";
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
export default function AchievementPortal({scope,exp,level,count,recent,classified,nearby,mastery}:{nearby:{title:string;value:number;target:number}[];mastery:{title:string;earned:number;total:number}[];classified:{title:string;percentage:number;rarity:string}[];scope:string;exp:number;level:number;count:number;recent:{title:string;description:string}|null}){
 const prestige=keeperPrestige(exp);
 const start=100*(level-1)**2,end=100*level**2;
 const bands=["common","uncommon","rare","epic","legendary","mythic"];
 const widgets:PortalGridWidget[]=[
 {id:"molt",title:"Molt Progression",icon:"achievement",render:size=><WidgetMetric title="Molt Progression" icon="achievement" metrics={[{label:"Molt",value:prestige.molt},{label:"Cycle level",value:prestige.level}]} progress={size==="small"?undefined:{value:prestige.cycleExp,max:MOLT_EXP,label:prestige.toNextMolt.toLocaleString("en-CA")+" EXP to next Molt"}}/>},
 {id:"nearby",title:"Almost There",icon:"challenge",render:()=> <WidgetMetric title="Almost There" icon="challenge" metrics={[]} note={nearby.length?undefined:"No tracked milestones in progress yet."}>{nearby.map(a=><div key={a.title}><small>{a.title} · {a.value}/{a.target}</small><progress style={{width:"100%"}} aria-label={a.title} value={a.value} max={a.target}/></div>)}</WidgetMetric>},
 {id:"mastery",title:"Mastery Progress",icon:"book",render:()=> <WidgetMetric title="Mastery Progress" icon="book" metrics={[]}>{mastery.map(a=><div key={a.title}><small>{a.title} · {a.earned}/{a.total}</small><progress style={{width:"100%"}} aria-label={a.title} value={a.earned} max={a.total}/></div>)}</WidgetMetric>},
 {id:"rarity",title:"Rarity Breakdown",icon:"achievement",render:size=><WidgetMetric title="Rarity Breakdown" icon="achievement" metrics={classified.length?bands.map(b=>({label:b,value:classified.filter(a=>a.rarity===b).length})).filter(b=>size==="large"||b.value>0):[{label:"Classified",value:0}]} note={classified.length?undefined:"Not enough rarity data yet."}/>},
 {id:"rarest",title:"Rarest Achievement",icon:"trophy",render:()=> <WidgetBulletin title="Rarest Achievement" icon="trophy" headline={classified[0]?.title??"Awaiting rarity data"} detail={classified[0]?classified[0].rarity+" · "+classified[0].percentage+"% unlocked":undefined} href="/account/progress#achievement-library" action="View achievements"/>},
 {id:"level",title:"Keeper Level",icon:"achievement",render:size=><WidgetMetric title="Keeper Level" icon="achievement" metrics={[{label:"Level",value:level}]} progress={size==="small"?undefined:{value:exp-start,max:end-start,label:(Math.max(0,end-exp)).toLocaleString("en-CA")+" EXP to next level"}}/>},
 {id:"experience",title:"Lifetime EXP",icon:"arrow-up",render:()=> <WidgetMetric title="Lifetime EXP" icon="arrow-up" metrics={[{label:"EXP earned",value:exp}]}/>},
 {id:"unlocks",title:"Achievement Count",icon:"trophy",render:()=> <WidgetMetric title="Achievement Count" icon="trophy" metrics={[{label:"Unlocked",value:count}]}/>},
 {id:"recent",title:"Recent Unlocks",icon:"calendar",render:size=><WidgetBulletin title="Recent Unlocks" icon="calendar" headline={recent?.title??"Your journey begins"} description={size==="large"?recent?.description:undefined} href="/account/progress#achievement-library" action="View achievements"/>}
 ];
 return <section aria-label="Achievement portal"><PortalShell title="Achievements" icon="achievement" description="Your keeping journey, one milestone at a time." shortcuts={<PortalShortcutDock portal="achievements" scope={scope} label="Achievement shortcuts" defaults={shortcuts.map(s=>s.id)} features={shortcuts}/>}/><PortalWidgetWorkspace portal="achievements" title="Achievements" scope={scope} defaults={["level","experience","unlocks","recent"]} widgets={widgets}/></section>;
}
