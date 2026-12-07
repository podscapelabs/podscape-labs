"use client";
import Link from "next/link";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {useState,useRef} from "react";
import {ManagerColonies} from "./ManagerColonies";
import type {CollectionView} from "@/lib/collection-views";
import browser from "./ColoniesPortal.module.css";
import {ManagerWorkflowPanel,type ManagerWorkflow} from "./ManagerWorkflowPanel";
import type {ManagerBin} from "./ManagerCareWidgets";
import {speciesDisplayName,speciesScientificName,isSpeciesRecordActive} from "@/data/species";
import {PortalShell} from "./PortalShell";
import {PortalShortcutDock} from "./PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "./PortalWidgetWorkspace";
import {WidgetMetric} from "./WidgetGrid";
import {LatestReadingWidget} from "./ReadingPortalWidgets";
import {SubstrateCalculatorWidget} from "./InteractiveWidgets";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {binCardIdentity} from "@/lib/bin-identity";
import type {Enclosure} from "@/lib/keeper";
import type {SpeciesRecord} from "@/data/species";
import shell from "./PortalShell.module.css";

export function ColoniesPortal({scope,bins,records,collectedIds,initialView,initialQuery="",initialSpecies,intent,speciesView=false,embedded=false}:{scope:string;bins:Enclosure[];records:SpeciesRecord[];collectedIds:string[];initialView?:CollectionView;initialQuery?:string;initialSpecies?:string;intent?:"notes";speciesView?:boolean;embedded?:boolean}){
 const [workflow,setWorkflow]=useState<ManagerWorkflow|null>(null);
 const [view,setView]=useState<CollectionView|null>(initialView??"active");
 const [query,setQuery]=useState(initialQuery);
 const [speciesFocus,setSpeciesFocus]=useState(initialSpecies);
 const [browseIntent,setBrowseIntent]=useState(intent);
 const panel=useRef<HTMLDivElement>(null);
 const scrollPanel=()=>requestAnimationFrame(()=>panel.current?.scrollIntoView({block:"nearest"}));
 function browse(next:CollectionView,search=""){
  if(!canLeaveInlineWorkflow())return;
  setWorkflow(null);setSpeciesFocus(undefined);setBrowseIntent(undefined);setQuery(search);setView(next);scrollPanel();
 }
 function closePanel(){if(!canLeaveInlineWorkflow())return;setView(null);setWorkflow(null);setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);}

 const active=bins.filter(b=>!b.isArchived);
 const archived=bins.filter(b=>b.isArchived);
 const saved=collectedIds.filter(id=>!bins.some(b=>b.speciesId===id));
 const population=active.reduce((sum,b)=>sum+b.quantity,0);
 const byId=new Map(records.map(r=>[r.id,r]));
 const recent=[...active].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)).map(b=>({id:b.id,title:binCardIdentity(b,byId.get(b.speciesId)).title,detail:[b.name,b.label,b.quantity+" recorded"].filter(Boolean).join(" · "),href:"/keeper/"+b.id}));
 const allHref="/keeper?view=colonies";
 const managerBins:ManagerBin[]=active.map(b=>{const r=byId.get(b.speciesId),identity=binCardIdentity(b,r);return {...b,species:r?speciesDisplayName(r):"Species",displayName:identity.title,scientificName:identity.scientific,binDetail:identity.binName}});
 const speciesOptions=records.filter(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)).map(r=>({id:r.id,name:speciesDisplayName(r),scientific:speciesScientificName(r),existingNames:bins.filter(b=>b.speciesId===r.id).map(b=>b.name)})).sort((a,b)=>a.name.localeCompare(b.name));
 const open=(mode:ManagerWorkflow)=>{if(workflow===mode||!canLeaveInlineWorkflow())return;setQuery("");setSpeciesFocus(undefined);setBrowseIntent(undefined);setWorkflow(mode);scrollPanel()};
 const acquired=[...active].sort((a,b)=>Date.parse(b.acquiredOn||b.createdAt)-Date.parse(a.acquiredOn||a.createdAt)).map(b=>({id:b.id,title:binCardIdentity(b,byId.get(b.speciesId)).title,detail:b.acquiredOn||"Added "+b.createdAt.slice(0,10),href:"/keeper/"+b.id}));
 const widgets:PortalGridWidget[]=[
  {id:"overview",title:"Collection Overview",icon:"jar",render:size=><WidgetMetric title="Collection Overview" icon="jar" metrics={[{label:"Active bins",value:active.length},{label:"Recorded pods",value:population},...(size==="small"?[]:[{label:"Collected species",value:collectedIds.length},{label:"Archived",value:archived.length}])]} onAction={()=>browse("active")} action="Browse colonies"/>},
  {id:"recent",title:"Recent Colonies",icon:"jar",render:()=> <LatestReadingWidget title="Recent Colonies" icon="jar" entries={recent} allHref={allHref} empty="No active colonies yet. Add a bin to get started."/>},
  {id:"population",title:"Population Tracking",icon:"community",render:()=> <WidgetMetric title="Population Tracking" icon="community" metrics={[{label:"Zero-count bins",value:active.filter(b=>b.quantity===0).length},{label:"Bins with recorded pods",value:active.filter(b=>b.quantity>0).length}]} onAction={()=>open("population")} action="Update population"/>},
  {id:"saved",title:"Saved Species",icon:"bookmark",render:()=> <WidgetMetric title="Saved Species" icon="bookmark" metrics={[{label:"Saved without a bin",value:saved.length}]} onAction={()=>browse("saved")} action="Browse saved"/>},
  {id:"archived",title:"Archived Bins",icon:"bin",render:()=> <WidgetMetric title="Archived Bins" icon="bin" metrics={[{label:"Archived bins",value:archived.length}]} onAction={()=>browse("archived")} action="Browse archive"/>},
  {id:"acquired",title:"Recently Acquired",icon:"calendar",render:()=> <LatestReadingWidget title="Recently Acquired" icon="calendar" entries={acquired} allHref={allHref} empty="No active colonies yet."/>},
  {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <SubstrateCalculatorWidget size={size}/>}
 ];
 return <>
  <PortalShell title="Colony Manager" icon="grid" actions={<button type="button" onClick={()=>open("add")}>+ Add bin</button>}  search={<form className={shell.searchField} onSubmit={e=>{e.preventDefault();browse(view??"active",query)}} role="search"><PodscapeLineIcon name="search"/><input name="q" value={query} onChange={e=>setQuery(e.target.value)} type="search" aria-label="Search your colonies" placeholder="Search colonies…" maxLength={200}/><button type="submit" aria-label="Search"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={embedded?null:<PortalShortcutDock portal="colonies" scope={scope} label="My Colonies shortcuts" defaults={["bins","add","care","saved","archived","manager"]} features={[
   {id:"bins",label:"All bins",icon:"jar",onClick:()=>browse("active")},
   {id:"add",label:"Add bin",icon:"bin",onClick:()=>open("add")},
   {id:"care",label:"Quick Care",icon:"droplet",onClick:()=>open("care")},
   {id:"saved",label:"Saved species",icon:"bookmark",onClick:()=>browse("saved")},
   {id:"archived",label:"Archived",icon:"bin",onClick:()=>browse("archived")},
   {id:"manager",label:"Overview",icon:"manager",href:"/keeper"},
   {id:"population",label:"Population",icon:"community",onClick:()=>open("population")},
   {id:"notes",label:"Add note",icon:"note",onClick:()=>open("notes")},
   {id:"import",label:"Import",icon:"note",href:"/keeper/import"},
   {id:"index",label:"Index",icon:"leaf",href:"/ledger"}
  ]}/>}/>
  {view||workflow?<div ref={panel} id="colony-portal-workflow">
   {view&&!workflow?<section className={browser.panel} aria-label="Browse collection">
    <div className={browser.controls}><nav aria-label="Collection views">{(speciesView||view==="saved"?["active","saved","archived"] as const:["active","archived"] as const).map(item=><button type="button" key={item} aria-pressed={view===item} onClick={()=>browse(item)}>{item==="active"?"Active":item==="saved"?"Saved":"Archived"}</button>)}</nav>{!embedded&&<button type="button" data-ps-action="icon" aria-label="Close collection" onClick={closePanel}><PodscapeLineIcon name="close"/></button>}</div>
    <ManagerColonies key={view+":"+(speciesFocus||"")} scope={scope} explicitView records={records} bins={bins.filter(b=>view==="archived"?b.isArchived:!b.isArchived)} allBins={bins} collectedIds={collectedIds} initialSpecies={speciesFocus} fixedMode={embedded?(speciesView||view==="saved"||speciesFocus?"species":"bins"):undefined} externalQuery={query} onQueryChange={setQuery} intent={browseIntent} archivedView={view==="archived"} savedView={view==="saved"}/>
   </section>:null}
   {workflow?<ManagerWorkflowPanel key={workflow} mode={workflow} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>setWorkflow(null)}/>:null}
  </div>:null}
  <Link href="/keeper?view=overview" onClick={event=>{if(!canLeaveInlineWorkflow())event.preventDefault()}}>My dashboard →</Link>
  <PortalWidgetWorkspace portal="colonies" title="My Colonies" scope={scope} widgets={widgets} defaults={["overview","recent","population","saved","archived"]}/>
 </>;
}
