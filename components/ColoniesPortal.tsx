"use client";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {RotatingUpdateWidget} from "./RotatingUpdateWidget";
import {CollectionMarketValue} from "./CollectionMarketValue";
import {useState,useRef} from "react";
import {ManagerColonies} from "./ManagerColonies";
import type {CollectionView} from "@/lib/collection-views";
import browser from "./ColoniesPortal.module.css";
import {ManagerWorkflowPanel,type ManagerWorkflow} from "./ManagerWorkflowPanel";
import {ManagerCareOverview,ManagerActivityFeed,type ManagerBin,type ManagerEvent} from "./ManagerCareWidgets";
import {substrateOptions,speciesDisplayName,speciesScientificName,isSpeciesRecordActive} from "@/data/species";
import {HabitatPlanner} from "./HabitatPlanner";

import {PortalShell} from "./PortalShell";
import {PortalShortcutDock} from "./PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "./PortalWidgetWorkspace";
import {WidgetMetric} from "./WidgetGrid";
import {ColonyRecordSummary} from "./ColonyRecordSummary";
import {ColonyWatchWidget,SubstrateCalculatorWidget} from "./InteractiveWidgets";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {binCardIdentity} from "@/lib/bin-identity";
import type {Enclosure} from "@/lib/keeper";
import type {SpeciesRecord} from "@/data/species";
import shell from "./PortalShell.module.css";

export function ColoniesPortal({scope,bins,records,collectedIds,initialView,initialQuery="",initialSpecies,intent,initialWorkflow,events=[],activityAvailable=true,embedded=false}:{scope:string;bins:Enclosure[];records:SpeciesRecord[];collectedIds:string[];initialView?:CollectionView;initialQuery?:string;initialSpecies?:string;intent?:"notes";initialWorkflow?:ManagerWorkflow;events?:ManagerEvent[];activityAvailable?:boolean;speciesView?:boolean;embedded?:boolean}){
 const [anchor,setAnchor]=useState<string|null>(null);
 const [workflow,setWorkflow]=useState<ManagerWorkflow|null>(initialWorkflow??null);
 const [workflowBin,setWorkflowBin]=useState<string|null>(null);
 const [view,setView]=useState<CollectionView|null>(initialView??null);
 const [query,setQuery]=useState(initialQuery);
 const [speciesFocus,setSpeciesFocus]=useState(initialSpecies);
 const [browseIntent,setBrowseIntent]=useState(intent);
 const panel=useRef<HTMLDivElement>(null);
 const scrollPanel=()=>requestAnimationFrame(()=>panel.current?.scrollIntoView({block:"nearest"}));
 function browse(next:CollectionView,search="",species?:string){
  if(!canLeaveInlineWorkflow())return;
  setAnchor(null);setWorkflow(null);setSpeciesFocus(species);setBrowseIntent(undefined);setQuery(search);setView(next);scrollPanel();
 }
 function closePanel(){if(!canLeaveInlineWorkflow())return;setView(null);setWorkflow(null);setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);}

 const active=bins.filter(b=>!b.isArchived);
 const activeById=new Map(active.map(bin=>[bin.id,bin]));
 const recordImages=Object.fromEntries(records.map(r=>[r.id,r.image]));
 const archived=bins.filter(b=>b.isArchived);
 const saved=collectedIds.filter(id=>!bins.some(b=>b.speciesId===id));
 const savedEntries=records.filter(r=>saved.includes(r.id)).map(r=>({id:r.id,title:speciesDisplayName(r),detail:speciesScientificName(r),href:"/ledger/"+r.slug})).sort((a,b)=>a.title.localeCompare(b.title));
 const population=active.reduce((sum,b)=>sum+b.quantity,0);
 const byId=new Map(records.map(r=>[r.id,r]));
 const managerBins:ManagerBin[]=active.map(b=>{const r=byId.get(b.speciesId),identity=binCardIdentity(b,r);return {...b,species:r?speciesDisplayName(r):"Species",displayName:identity.title,scientificName:identity.scientific,binDetail:identity.binName}});
 const speciesOptions=records.filter(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)).map(r=>({id:r.id,name:speciesDisplayName(r),scientific:speciesScientificName(r),existingNames:bins.filter(b=>b.speciesId===r.id).map(b=>b.name)})).sort((a,b)=>a.name.localeCompare(b.name));
 const open=(mode:ManagerWorkflow,origin:string|null=null,id:string|null=null)=>{if((workflow===mode&&workflowBin===id)||!canLeaveInlineWorkflow())return;setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);setView(null);setAnchor(origin);setWorkflowBin(id);setWorkflow(mode);scrollPanel()};
 const widgets:PortalGridWidget[]=[
  {id:"myBins",title:"My Bins",icon:"jar",render:size=><RotatingUpdateWidget title="My Bins" icon="jar" items={managerBins.map(b=>({title:b.displayName,description:size==="large"?[b.scientificName,b.binDetail,b.label,b.status.replaceAll("-"," ")].filter(Boolean).join(" · "):"",href:"/keeper/"+b.id,image:byId.get(activeById.get(b.id)?.speciesId||"")?.image||undefined,label:b.quantity.toLocaleString("en-CA")+" recorded",meta:size==="medium"?b.binDetail||b.label||b.scientificName:undefined}))} href="/keeper/collection?view=active" empty="Add your first bin"/>},
  ...([{id:"marketCoverage",title:"Market Pricing Coverage",mode:"coverage"},{id:"marketLeaders",title:"Most Valuable Species",mode:"leaders"},{id:"marketEvidence",title:"Market Evidence",mode:"evidence"}] as const).map(w=>({id:w.id,title:w.title,icon:"jar" as const,render:(size:"small"|"medium"|"large")=><CollectionMarketValue bins={active} size={size} scope={scope} mode={w.mode} onBrowseSpecies={id=>browse("active","",id)} names={Object.fromEntries(speciesOptions.map(s=>[s.id,s.name]))} images={recordImages}/>})),
  {id:"marketValue",title:"Market Collection Value",icon:"jar",render:size=><CollectionMarketValue bins={active} size={size} scope={scope}/>},
  {id:"care",title:"Care Due",icon:"calendar",render:size=><ManagerCareOverview bins={managerBins} size={size} onCare={id=>open("care","care",id)} onSchedule={()=>open("schedule","care")}/>},
  {id:"activity",title:"Recent Care",icon:"note",render:size=><ManagerActivityFeed events={events} available={activityAvailable} size={size}/>},
  {id:"insights",title:"Breeding Watch",icon:"leaf",render:size=><ColonyRecordSummary mode="breeding" bins={managerBins} events={events} available={activityAvailable} size={size}/>},
  {id:"watch",title:"Colony Watch",icon:"jar",render:size=><ColonyWatchWidget bins={managerBins} scope={scope} size={size}/>},
  {id:"overview",title:"Collection Overview",icon:"jar",render:size=><WidgetMetric title="Collection Overview" icon="jar" metrics={[{label:"Recorded pods",value:population},...(size==="small"?[]:[{label:"Active bins",value:active.length}]),...(size!=="large"?[]:[{label:"Collected species",value:collectedIds.length},{label:"Archived",value:archived.length}])]} href="/keeper/collection?view=active" action="Browse colonies"/>},
  {id:"population",title:"Population Trends",icon:"community",render:size=><ColonyRecordSummary mode="population" bins={managerBins} events={events} available={activityAvailable} size={size}/>},
  {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <SubstrateCalculatorWidget options={substrateOptions(records)} size={size}/>},
  {id:"feedingEssentials",title:"Feeding Reference",icon:"leaf",render:size=> <HabitatPlanner scope={scope} records={records} mode="feeding" size={size}/>},
  {id:"gradient",title:"Moisture Guide",icon:"droplet",render:size=> <HabitatPlanner scope={scope} records={records} mode="gradient" size={size}/>}
 ];
 return <>
  <PortalShell title="My Colonies" icon="grid" actions={null}  search={<form className={shell.searchField} onSubmit={e=>{e.preventDefault();browse("active",query)}} role="search"><PodscapeLineIcon name="search"/><input name="q" value={query} onChange={e=>setQuery(e.target.value)} type="search" aria-label="Search your colonies" placeholder="Search colonies…" maxLength={200}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={embedded?null:<PortalShortcutDock portal="colonies" scope={scope} label="My Colonies shortcuts" defaults={["bins","care","add","scan","schedule","history"]} features={[
   {id:"bins",label:"All bins",icon:"jar",onClick:()=>browse("active")},
   {id:"add",label:"Add bin",icon:"bin",onClick:()=>open("add")},
   {id:"care",label:"Care",icon:"droplet",onClick:()=>open("care")},
   {id:"archived",label:"Archived",icon:"bin",onClick:()=>browse("archived")},
   {id:"scan",label:"Scan QR",icon:"qr",href:"/keeper/scan"},
   {id:"schedule",label:"Schedule",icon:"calendar",onClick:()=>open("schedule")},
   {id:"history",label:"History",icon:"note",onClick:()=>open("history")},
   {id:"population",label:"Population",icon:"community",onClick:()=>open("population",null,workflowBin)},
   {id:"notes",label:"Add note",icon:"note",onClick:()=>open("notes")},
   {id:"import",label:"Import",icon:"note",href:"/keeper/import"},
   {id:"index",label:"Index",icon:"leaf",href:"/ledger"}
  ]}/>}/>
  {view||workflow&&!anchor?<div ref={panel} id="colony-portal-workflow">
   {view&&!workflow?<section className={browser.panel} aria-label="Browse collection">
    <div className={browser.controls}><nav aria-label="Collection views">{(["active","saved","archived"] as const).map(item=><button type="button" data-ps-action="secondary" key={item} aria-pressed={view===item} onClick={()=>browse(item)}>{item==="active"?"Active":item==="saved"?"Saved":"Archived"}</button>)}</nav>{!embedded&&<button type="button" data-ps-action="icon" aria-label="Close collection" onClick={closePanel}><PodscapeLineIcon name="close"/></button>}</div>
    <ManagerColonies key={view+":"+(speciesFocus||"")} scope={scope} explicitView records={speciesFocus?records.filter(record=>record.id===speciesFocus):records} bins={bins.filter(b=>b.isArchived===(view==="archived")&&(!speciesFocus||b.speciesId===speciesFocus))} allBins={bins} collectedIds={collectedIds} initialSpecies={speciesFocus} fixedMode={view==="saved"||speciesFocus&&byId.has(speciesFocus)?"species":speciesFocus?"bins":undefined} externalQuery={query} onQueryChange={setQuery} onPopulation={id=>open("population",null,id)} intent={browseIntent} archivedView={view==="archived"} savedView={view==="saved"}/>
   </section>:null}
   {workflow?<ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>setWorkflow(null)}/>:null}
  </div>:null}

  {!embedded&&<PortalWidgetWorkspace portal="colonies" title="My Colonies" scope={scope} widgets={widgets} defaults={["overview","care","activity","population"]} introducedDefaults={["care","activity"]} legacyStorageKey={"podscape-manager-layout-v1:"+scope} retiredWidgetAliases={{stats:"overview",habitatPlanner:"substrate"}} inlineAfter={anchor} inlineContent={workflow&&anchor?<div ref={panel}><ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>{setWorkflow(null);setAnchor(null)}}/></div>:null}/>}
 </>;
}
