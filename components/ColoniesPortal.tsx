"use client";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {useState,useRef} from "react";
import {ManagerColonies} from "./ManagerColonies";
import type {CollectionView} from "@/lib/collection-views";
import browser from "./ColoniesPortal.module.css";
import {ManagerWorkflowPanel,type ManagerWorkflow} from "./ManagerWorkflowPanel";
import {ManagerCareOverview,ManagerActivityFeed,ManagerInsights,type ManagerBin,type ManagerEvent} from "./ManagerCareWidgets";
import {speciesDisplayName,speciesScientificName,isSpeciesRecordActive} from "@/data/species";
import {HabitatPlanner} from "./HabitatPlanner";
import {QuickIndexLookup} from "./QuickIndexLookup";
import {PortalShell} from "./PortalShell";
import {PortalShortcutDock} from "./PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "./PortalWidgetWorkspace";
import {WidgetMetric} from "./WidgetGrid";
import {LatestReadingWidget} from "./ReadingPortalWidgets";
import {QuickBinWidget,ColonyWatchWidget} from "./InteractiveWidgets";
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
 function browse(next:CollectionView,search=""){
  if(!canLeaveInlineWorkflow())return;
  setAnchor(null);setWorkflow(null);setSpeciesFocus(undefined);setBrowseIntent(undefined);setQuery(search);setView(next);scrollPanel();
 }
 function closePanel(){if(!canLeaveInlineWorkflow())return;setView(null);setWorkflow(null);setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);}

 const active=bins.filter(b=>!b.isArchived);
 const archived=bins.filter(b=>b.isArchived);
 const saved=collectedIds.filter(id=>!bins.some(b=>b.speciesId===id));
 const savedEntries=records.filter(r=>saved.includes(r.id)).map(r=>({id:r.id,title:speciesDisplayName(r),detail:speciesScientificName(r),href:"/ledger/"+r.slug})).sort((a,b)=>a.title.localeCompare(b.title));
 const population=active.reduce((sum,b)=>sum+b.quantity,0);
 const byId=new Map(records.map(r=>[r.id,r]));
 const [recentSort,setRecentSort]=useState<"updated"|"acquired">("updated");
 const recent=[...active].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)).map(b=>({id:b.id,title:binCardIdentity(b,byId.get(b.speciesId)).title,detail:[binCardIdentity(b,byId.get(b.speciesId)).scientific,b.quantity+" recorded"].filter(Boolean).join(" · "),href:"/keeper/"+b.id}));
 const allHref="/keeper/collection?view=active";
 const managerBins:ManagerBin[]=active.map(b=>{const r=byId.get(b.speciesId),identity=binCardIdentity(b,r);return {...b,species:r?speciesDisplayName(r):"Species",displayName:identity.title,scientificName:identity.scientific,binDetail:identity.binName}});
 const speciesOptions=records.filter(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)).map(r=>({id:r.id,name:speciesDisplayName(r),scientific:speciesScientificName(r),existingNames:bins.filter(b=>b.speciesId===r.id).map(b=>b.name)})).sort((a,b)=>a.name.localeCompare(b.name));
 const open=(mode:ManagerWorkflow,origin:string|null=null,id:string|null=null)=>{if((workflow===mode&&workflowBin===id)||!canLeaveInlineWorkflow())return;setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);setView(null);setAnchor(origin);setWorkflowBin(id);setWorkflow(mode);scrollPanel()};
 const acquired=[...active].sort((a,b)=>Date.parse(b.acquiredOn||b.createdAt)-Date.parse(a.acquiredOn||a.createdAt)).map(b=>({id:b.id,title:binCardIdentity(b,byId.get(b.speciesId)).title,detail:b.acquiredOn||"Added "+b.createdAt.slice(0,10),href:"/keeper/"+b.id}));
 const widgets:PortalGridWidget[]=[
  {id:"habitatPlanner",title:"Habitat Overview",icon:"jar",render:size=> <HabitatPlanner scope={scope} records={records} size={size}/>},
  {id:"indexLookup",title:"Quick Index Lookup",icon:"search",render:()=> <QuickIndexLookup records={records}/>},
  {id:"quickBin",title:"Quick Bin",icon:"jar",render:size=><QuickBinWidget bins={managerBins} size={size} onOpen={(mode,id)=>open(mode,"quickBin",id)}/>},
  {id:"care",title:"Care Schedule",icon:"calendar",render:size=><ManagerCareOverview bins={managerBins} size={size} onCare={id=>open("care","care",id)} onSchedule={()=>open("schedule","care")}/>},
  {id:"activity",title:"Recent Care",icon:"note",render:size=><ManagerActivityFeed events={events} available={activityAvailable} size={size}/>},
  {id:"insights",title:"Colony Insights",icon:"leaf",render:size=><ManagerInsights bins={managerBins} events={events} available={activityAvailable} size={size}/>},
  {id:"watch",title:"Colony Watch",icon:"jar",render:size=><ColonyWatchWidget bins={managerBins} scope={scope} size={size}/>},
  {id:"overview",title:"Collection Overview",icon:"jar",render:size=><WidgetMetric title="Collection Overview" icon="jar" metrics={[{label:"Active bins",value:active.length},{label:"Recorded pods",value:population},...(size!=="large"?[]:[{label:"Collected species",value:collectedIds.length},{label:"Archived",value:archived.length}])]} href="/keeper/collection?view=active" action="Browse colonies"/>},
  {id:"recent",title:"Recent Colonies",icon:"jar",render:size=> <div><div role="group" aria-label="Sort recent colonies"><button type="button" data-ps-action="text" aria-pressed={recentSort==="updated"} onClick={()=>setRecentSort("updated")}>Updated</button><button type="button" data-ps-action="text" aria-pressed={recentSort==="acquired"} onClick={()=>setRecentSort("acquired")}>Acquired</button></div><LatestReadingWidget title={recentSort==="updated"?"Recent Colonies":"Recently Acquired"} icon="jar" entries={(recentSort==="updated"?recent:acquired).slice(0,size==="small"?1:size==="medium"?2:5)} allHref={allHref} empty="No active colonies yet. Add a bin to get started."/></div>},
  {id:"population",title:"Population Tracking",icon:"community",render:()=> <WidgetMetric title="Population Tracking" icon="community" metrics={[{label:"Bins with recorded pods",value:active.filter(b=>b.quantity>0).length},{label:"Bins without recorded pods",value:active.filter(b=>b.quantity===0).length}]} onAction={()=>open("population","population")} action="Update population"/>},
  {id:"saved",title:"Saved Species",icon:"bookmark",render:size=> <LatestReadingWidget title="Saved Species" icon="bookmark" entries={savedEntries.slice(0,size==="small"?1:size==="medium"?2:4)} allHref="/keeper/collection?view=saved" empty="No saved species without bins."/>},
  {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <HabitatPlanner scope={scope} records={records} mode="substrate" size={size}/>},
  {id:"humidity",title:"Humidity Calculator",icon:"droplet",render:size=> <HabitatPlanner scope={scope} records={records} mode="humidity" size={size}/>},
  {id:"feedingEssentials",title:"Feeding Essentials",icon:"leaf",render:size=> <HabitatPlanner scope={scope} records={records} mode="feeding" size={size}/>},
  {id:"gradient",title:"Gradient Calculator",icon:"droplet",render:size=> <HabitatPlanner scope={scope} records={records} mode="gradient" size={size}/>}
 ];
 return <>
  <PortalShell title="My Colonies" icon="grid" actions={null}  search={<form className={shell.searchField} onSubmit={e=>{e.preventDefault();browse("active",query)}} role="search"><PodscapeLineIcon name="search"/><input name="q" value={query} onChange={e=>setQuery(e.target.value)} type="search" aria-label="Search your colonies" placeholder="Search colonies…" maxLength={200}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={embedded?null:<PortalShortcutDock portal="colonies" scope={scope} label="My Colonies shortcuts" defaults={["bins","care","add","scan","schedule","history"]} features={[
   {id:"bins",label:"All bins",icon:"jar",onClick:()=>browse("active")},
   {id:"add",label:"Add bin",icon:"bin",onClick:()=>open("add")},
   {id:"care",label:"Quick Care",icon:"droplet",onClick:()=>open("care")},
   {id:"archived",label:"Archived",icon:"bin",onClick:()=>browse("archived")},
   {id:"scan",label:"Scan QR",icon:"qr",href:"/keeper/scan"},
   {id:"schedule",label:"Schedule",icon:"calendar",onClick:()=>open("schedule")},
   {id:"history",label:"History",icon:"note",onClick:()=>open("history")},
   {id:"bulkcare",label:"Multi-care",icon:"droplet",onClick:()=>open("bulk")},
   {id:"population",label:"Population",icon:"community",onClick:()=>open("population")},
   {id:"notes",label:"Add note",icon:"note",onClick:()=>open("notes")},
   {id:"import",label:"Import",icon:"note",href:"/keeper/import"},
   {id:"index",label:"Index",icon:"leaf",href:"/ledger"}
  ]}/>}/>
  {view||workflow&&!anchor?<div ref={panel} id="colony-portal-workflow">
   {view&&!workflow?<section className={browser.panel} aria-label="Browse collection">
    <div className={browser.controls}><nav aria-label="Collection views">{(["active","saved","archived"] as const).map(item=><button type="button" data-ps-action="secondary" key={item} aria-pressed={view===item} onClick={()=>browse(item)}>{item==="active"?"Active":item==="saved"?"Saved":"Archived"}</button>)}</nav>{!embedded&&<button type="button" data-ps-action="icon" aria-label="Close collection" onClick={closePanel}><PodscapeLineIcon name="close"/></button>}</div>
    <ManagerColonies key={view+":"+(speciesFocus||"")} scope={scope} explicitView records={records} bins={bins.filter(b=>view==="archived"?b.isArchived:!b.isArchived)} allBins={bins} collectedIds={collectedIds} initialSpecies={speciesFocus} fixedMode={view==="saved"||speciesFocus?"species":undefined} externalQuery={query} onQueryChange={setQuery} intent={browseIntent} archivedView={view==="archived"} savedView={view==="saved"}/>
   </section>:null}
   {workflow?<ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>setWorkflow(null)}/>:null}
  </div>:null}

  {!embedded&&<PortalWidgetWorkspace portal="colonies" title="My Colonies" scope={scope} widgets={widgets} defaults={["overview","care","recent","activity","population","watch","saved"]} introducedDefaults={["care","activity"]} legacyStorageKey={"podscape-manager-layout-v1:"+scope} retiredWidgetAliases={{acquired:"recent",stats:"overview",enclosures:"recent"}} inlineAfter={anchor} inlineContent={workflow&&anchor?<div ref={panel}><ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>{setWorkflow(null);setAnchor(null)}}/></div>:null}/>}
 </>;
}
