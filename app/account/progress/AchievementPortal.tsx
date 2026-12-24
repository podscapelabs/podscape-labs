"use client";
import {useEffect,useState} from "react";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {PortalInlinePanel} from "@/components/PortalInlinePanel";
import styles from "@/app/shop/shop-home.module.css";
import AchievementLibrary from "./AchievementLibrary";
import {keeperPrestige,MOLT_EXP} from "@/lib/achievement-engine/prestige";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetMetric,WidgetBulletin} from "@/components/WidgetGrid";

const shortcuts:PortalShortcut[]=[
 {id:"library",label:"Badges",icon:"book",href:"/account/progress?view=achievements"},
 {id:"mastery",label:"Mastery",icon:"book",href:"/account/progress?view=mastery"},
 {id:"keeper",label:"Colonies",icon:"manager",href:"/keeper"},
 {id:"games",label:"Fun Zone",icon:"gamepad",href:"/fun-zone"},
 {id:"home",label:"Home",icon:"home",href:"/app"},
 {id:"community",label:"Community",icon:"community",href:"/community"}
];
export default function AchievementPortal({scope,exp,count,recent,speciesMasteries,classified,nearby,mastery,showcaseOptions,view,query}:{view:string;query:string;speciesMasteries:{id:string;title:string}[];showcaseOptions:{key:string;title:string}[];nearby:{title:string;value:number;target:number}[];mastery:{title:string;earned:number;total:number}[];classified:{title:string;percentage:number;rarity:string;cohort:string}[];scope:string;exp:number;level:number;count:number;recent:{title:string;description:string}|null}){
 const storageKey="podscape-achievement-showcase:"+scope;
 const [selection,setSelection]=useState<{scope:string;keys:string[]}>({scope:"",keys:[]});
 const [showcaseStatus,setShowcaseStatus]=useState("Loading showcase…"),[showcaseReady,setShowcaseReady]=useState(false),[saving,setSaving]=useState(false);
 useEffect(()=>{const controller=new AbortController();setShowcaseReady(false);setShowcaseStatus("Loading showcase…");
 fetch("/api/progress/showcase",{signal:controller.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("Showcase unavailable");return r.json()}).then(async data=>{
 if(controller.signal.aborted)return;
 let keys:string[]=Array.isArray(data.keys)?data.keys:[];
 if(data.keys===null){try{const raw=JSON.parse(localStorage.getItem(storageKey)||"[]");if(Array.isArray(raw))keys=[...new Set<string>(raw.filter((k:unknown):k is string=>typeof k==="string"&&showcaseOptions.some(a=>a.key===k)))].slice(0,3)}catch{}
 if(keys.length){const saved=await fetch("/api/progress/showcase",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({keys}),signal:controller.signal});if(!saved.ok)throw Error("Unable to migrate showcase");}}
 if(controller.signal.aborted)return;setSelection({scope,keys});setShowcaseReady(true);setShowcaseStatus("Saved to your account");
 }).catch(()=>{if(!controller.signal.aborted)setShowcaseStatus("Showcase unavailable. Reload to retry.")});return()=>controller.abort()},[scope,storageKey,showcaseOptions]);
 const selected=selection.scope===scope?selection.keys:[];
 const choose=async(index:number,key:string)=>{if(!showcaseReady||saving)return;const next=[...selected];next[index]=key;const keys=[...new Set(next.filter(k=>showcaseOptions.some(a=>a.key===k)))].slice(0,3);setSaving(true);setShowcaseStatus("Saving…");try{const r=await fetch("/api/progress/showcase",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({keys})});if(!r.ok)throw Error("Save failed");setSelection({scope,keys});setShowcaseStatus("Saved to your account")}catch{setShowcaseStatus("Could not save. Try again.")}finally{setSaving(false)}};
 const prestige=keeperPrestige(exp);
 const start=100*(prestige.level-1)**2,end=prestige.level===50?MOLT_EXP:100*prestige.level**2;
 const bands=["common","uncommon","rare","epic","legendary","mythic"];
 const widgets:PortalGridWidget[]=[
 {id:"showcase",title:"Personal Showcase",icon:"trophy",render:size=>size!=="large"?<WidgetBulletin title="Personal Showcase" icon="trophy" headline={showcaseOptions.find(a=>a.key===selected[0])?.title??"Choose your favourite badges"} detail={selected.length+" of 3 selected"} href="/account/progress?view=achievements" action="View"/>:<WidgetMetric title="Personal Showcase" icon="trophy" metrics={[]} note={"Choose up to three earned achievements. "+showcaseStatus}>{[0,1,2].map(i=><label key={i} style={{display:"block",minWidth:0}}><small>Badge {i+1}</small><select aria-label={"Showcase badge "+(i+1)} style={{width:"100%",minWidth:0}} disabled={!showcaseReady||saving} value={selected[i]??""} onChange={e=>void choose(i,e.target.value)}><option value="">Choose an achievement</option>{showcaseOptions.filter(a=>!selected.includes(a.key)||selected[i]===a.key).map(a=><option key={a.key} value={a.key}>{a.title}</option>)}</select></label>)}</WidgetMetric>},
 {id:"molt",title:"Molt Progression",icon:"achievement",render:size=><WidgetMetric title="Molt Progression" icon="achievement" metrics={[{label:"Molt",value:prestige.molt},{label:"Cycle level",value:prestige.level}]} progress={size==="small"?undefined:{value:prestige.cycleExp,max:MOLT_EXP,label:prestige.toNextMolt.toLocaleString("en-CA")+" EXP to next Molt"}}/>},
 {id:"nearby",title:"Almost There",icon:"challenge",render:size=> <WidgetMetric title="Almost There" icon="challenge" metrics={[]} note={nearby.length?undefined:"No tracked milestones in progress yet."}>{nearby.slice(0,size==="small"?1:size==="medium"?2:3).map(a=><div key={a.title}><small>{a.title} · {a.value}/{a.target}</small><progress style={{width:"100%"}} aria-label={a.title} value={a.value} max={a.target}/></div>)}</WidgetMetric>},
 {id:"mastery",title:"Mastery Progress",icon:"book",render:size=> <WidgetMetric title="Mastery Progress" icon="book" metrics={[]}>{mastery.slice(0,size==="small"?1:size==="medium"?2:4).map(a=><div key={a.title}><small>{a.title} · {a.earned}/{a.total}</small><progress style={{width:"100%"}} aria-label={a.title} value={a.earned} max={Math.max(1,a.total)}/></div>)}<a href="/account/progress?view=mastery">Explore all mastery →</a></WidgetMetric>},
 {id:"rarity",title:"Rarity Breakdown",icon:"achievement",render:size=><WidgetMetric title="Rarity Breakdown" icon="achievement" metrics={classified.length?(size==="small"?[{label:"Classified",value:classified.length}]:bands.map(b=>({label:b,value:classified.filter(a=>a.rarity===b).length})).filter(b=>size==="large"||b.value>0).slice(0,size==="medium"?3:6)):[{label:"Classified",value:0}]} note={classified.length?undefined:"Calibrating rarity as the community grows."}/>},
 {id:"rarest",title:"Rarest Achievement",icon:"trophy",render:size=> <WidgetBulletin description={size==="large"&&classified[0]?"Based on "+classified[0].cohort+".":undefined} title="Rarest Achievement" icon="trophy" headline={classified[0]?.title??"Rarity pending"} detail={classified[0]?classified[0].rarity+" · "+classified[0].percentage+"% unlocked":undefined} href="/account/progress?view=achievements" action="View"/>},
 {id:"level",title:"Keeper Progression",icon:"achievement",render:size=><WidgetMetric title="Keeper Progression" icon="achievement" metrics={[{label:"Level",value:prestige.level},{label:"Molt",value:prestige.molt},...(size==="small"?[]:[{label:"Lifetime EXP",value:exp.toLocaleString("en-CA")}])]} progress={size==="small"?undefined:{value:Math.max(0,prestige.cycleExp-start),max:end-start,label:(Math.max(0,end-prestige.cycleExp)).toLocaleString("en-CA")+(prestige.level===50?" EXP to next Molt":" EXP to next level")}}/>},
 {id:"experience",title:"Lifetime EXP",icon:"arrow-up",render:()=> <WidgetMetric title="Lifetime EXP" icon="arrow-up" metrics={[{label:"EXP earned",value:exp.toLocaleString("en-CA")}]}/>},
 {id:"speciesMasteries",title:"Species Masteries",icon:"leaf",render:size=><WidgetMetric title="Species Masteries" icon="leaf" metrics={[{label:"Species with milestones",value:speciesMasteries.length}]} href="/account/progress?view=mastery" action="Explore mastery">{size!=="small"?speciesMasteries.slice(0,size==="medium"?2:4).map(s=><a key={s.id} href={"/account/progress?view=mastery&q="+encodeURIComponent(s.title)}>{s.title} →</a>):null}</WidgetMetric>},
 {id:"unlocks",title:"Achievement Count",icon:"trophy",render:()=> <WidgetMetric title="Achievement Count" icon="trophy" metrics={[{label:"Unlocked",value:count.toLocaleString("en-CA")}]}/>},
 {id:"recent",title:"Recent Unlocks",icon:"calendar",render:size=><WidgetBulletin title="Recent Unlocks" icon="calendar" headline={recent?.title??"Your journey begins"} description={size==="large"?recent?.description:undefined} href="/account/progress?view=achievements" action="View"/>}
 ];
 return <main className={styles.page}><div className={styles.wrap}><PortalShell title="My Progress" icon="achievement" description="Track your level, milestones and achievements." search={<form data-portal-search-field className={styles.search} action="/account/progress" method="get" role="search"><PodscapeLineIcon name="search"/><input type="hidden" name="view" value="achievements"/><input name="q" type="search" aria-label="Search achievements" placeholder="Search achievements…" defaultValue={query} maxLength={100}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="achievements" scope={scope} label="Progress shortcuts" defaults={shortcuts.map(s=>s.id)} features={shortcuts}/>}/>{view?<div className={styles.shopBrowse}><PortalInlinePanel title={view==="mastery"?"Mastery":"Achievements"} closeHref="/account/progress"><AchievementLibrary key={view+query} initialMode={view==="mastery"?"mastery":"achievements"} initialQuery={query}/></PortalInlinePanel></div>:<PortalWidgetWorkspace portal="achievements" title="My Progress" scope={scope} defaults={["level","unlocks","recent","speciesMasteries"]} retiredWidgetAliases={{experience:"level",molt:"level"}} introducedDefaults={["speciesMasteries"]} widgets={widgets.filter(w=>w.id!=="experience"&&w.id!=="molt")}/>}</div></main>;
}
