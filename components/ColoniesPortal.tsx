"use client";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {RotatingUpdateWidget} from "./RotatingUpdateWidget";
import {CollectionMarketValue} from "./CollectionMarketValue";
import {useState,useRef,useEffect,startTransition} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {ManagerColonies} from "./ManagerColonies";
import {COLONY_WORKSPACE_HREFS,type ColonyDirectoryTask} from "@/lib/colony-workspace-navigation";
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
import {ColonyWorkspaceClose} from "./ColonyWorkspaceClose";
import {KeeperCareSchedule} from "./KeeperCareSchedule";

export function ColoniesPortal({scope,bins:serverBins,records,collectedIds,initialView,initialQuery="",initialSpecies,intent,initialWorkflow,initialDirectoryTask,initialSelectedBin,careDates=null,events=[],activityAvailable=true,embedded=false}:{scope:string;bins:Enclosure[];records:SpeciesRecord[];collectedIds:string[];initialView?:CollectionView;initialQuery?:string;initialSpecies?:string;intent?:"notes";initialWorkflow?:ManagerWorkflow;initialDirectoryTask?:ColonyDirectoryTask;initialSelectedBin?:string;careDates?:Record<string,string|null>|null;events?:ManagerEvent[];activityAvailable?:boolean;speciesView?:boolean;embedded?:boolean}){
 const router=useRouter();
 const [populationUpdates,setPopulationUpdates]=useState<Record<string,Pick<Enclosure,"quantity"|"breeding"|"updatedAt">>>({});
 const bins=serverBins.map(bin=>{const updated=populationUpdates[bin.id];return updated&&Date.parse(updated.updatedAt)>Date.parse(bin.updatedAt)?{...bin,...updated}:bin});

 const isFocused=(mode:ManagerWorkflow|undefined|null)=>mode==="care"||mode==="population"||mode==="bulk";
 const [anchor,setAnchor]=useState<string|null>(null);
 const [workflow,setWorkflow]=useState<ManagerWorkflow|null>(initialWorkflow&&!isFocused(initialWorkflow)?initialWorkflow:null);
 const [workflowBin,setWorkflowBin]=useState<string|null>(null);
 const [focused,setFocused]=useState<{mode:ManagerWorkflow;id:string|null;ids?:string[]}|null>(initialWorkflow&&isFocused(initialWorkflow)?{mode:initialWorkflow,id:null}:null);
 const [notice,setNotice]=useState("");
 const [selectionVersion,setSelectionVersion]=useState(0);
 const [sessionLogged,setSessionLogged]=useState<string[]>([]);
 const [selectionRequest,setSelectionRequest]=useState<{binId:string;version:number}|null>(null);
 const careSession=focused?.mode==="bulk"&&!!focused.ids?.length;
 useEffect(()=>{if(!notice)return;const timer=window.setTimeout(()=>setNotice(""),5000);return()=>window.clearTimeout(timer)},[notice]);
 const view=initialView;
 const panel=useRef<HTMLDivElement>(null);
 const scrollPanel=()=>requestAnimationFrame(()=>panel.current?.scrollIntoView({block:"nearest"}));
 function browse(next:CollectionView,search="",species?:string){
  if(!canLeaveInlineWorkflow())return;
  const params=new URLSearchParams({view:next});if(search.trim())params.set("q",search.trim());if(species)params.set("species",species);
  router.push("/keeper/collection?"+params.toString());
 }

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
 const open=(mode:ManagerWorkflow,origin:string|null=null,id:string|null=null)=>{
  if(!canLeaveInlineWorkflow())return;
  setNotice("");
  if(mode==="schedule"){router.push("/keeper/collection?workflow=schedule");return;}
  if(isFocused(mode)){
   setWorkflow(null);setAnchor(null);setFocused({mode,id});return;
  }
  setFocused(null);setAnchor(origin);setWorkflowBin(id);setWorkflow(mode);scrollPanel();
 };
 const needsRefresh=useRef(false);
 const finishFocused=()=>{setFocused(null);if(needsRefresh.current){needsRefresh.current=false;startTransition(()=>router.refresh())}};
 const focusedSheet=focused?<ManagerWorkflowPanel key={focused.mode+":"+focused.id} mode={focused.mode} initialBinId={focused.id} initialBinIds={focused.ids} fixedBin={focused.mode!=="bulk"&&!!focused.id} presentation="sheet" onFastMutation={()=>{needsRefresh.current=true}} initialLogged={careSession?sessionLogged:undefined} onLoggedChange={careSession?setSessionLogged:undefined} bins={managerBins} onClose={()=>{if(careSession)setSelectionVersion(v=>v+1);finishFocused()}} onChangeSelection={()=>finishFocused()} onSwitchWorkflow={(mode,id)=>{finishFocused();setFocused({mode,id:id??null})}} onRequestSelection={view==="active"&&!initialSpecies?id=>{finishFocused();setSelectionRequest(old=>({binId:id,version:(old?.version??0)+1}))}:undefined} onPopulationSaved={(message,updated)=>{if(updated)setPopulationUpdates(old=>({...old,[updated.id]:updated}));setNotice(message);finishFocused()}} onCareFinished={message=>{setNotice(message);finishFocused();setSelectionVersion(v=>v+1)}}/>:null;
 const feedback=notice?<p className={browser.feedback} role="status">{notice}<button type="button" aria-label="Dismiss confirmation" onClick={()=>setNotice("")}><PodscapeLineIcon name="close"/></button></p>:null;
 if(initialWorkflow==="schedule"&&!view)return <section className={browser.directory} aria-label="Care Schedule" data-colony-care-workspace>
  <PortalShell title="Care Schedule" icon="calendar" actions={<ColonyWorkspaceClose title="Care Schedule" routeKey="/keeper/collection?workspace"/>} search={null} shortcuts={null}/>
  <KeeperCareSchedule bins={managerBins.map(bin=>({id:bin.id,name:bin.binDetail||bin.name,species:bin.displayName,label:bin.label,image:recordImages[activeById.get(bin.id)?.speciesId||""]}))} embedded dedicated/>
 </section>;
 if(view)return <section className={browser.directory} aria-label={initialDirectoryTask==="population"?"Population":"Colony Care"} data-colony-care-workspace>
  <ManagerColonies key={view+":"+(initialSpecies||"")} scope={scope} explicitView dedicated records={initialSpecies?records.filter(record=>record.id===initialSpecies):records} bins={bins.filter(b=>b.isArchived===(view==="archived")&&(!initialSpecies||b.speciesId===initialSpecies))} allBins={bins} collectedIds={collectedIds} initialSpecies={initialSpecies} initialQuery={initialQuery} initialTask={initialDirectoryTask} careDates={careDates} sessionLogged={sessionLogged} selectionRequest={selectionRequest} onSessionEnd={()=>setSessionLogged([])} initialSelectedBin={initialSelectedBin} fixedMode={view==="saved"||initialSpecies&&byId.has(initialSpecies)?"species":initialSpecies?"bins":undefined} selectionVersion={selectionVersion} onBulkCare={ids=>{if(canLeaveInlineWorkflow()){setNotice("");setFocused({mode:"bulk",id:null,ids})}}} onCare={id=>open("care",null,id)} onPopulation={id=>open("population",null,id)} intent={intent} archivedView={view==="archived"} savedView={view==="saved"}/>
  {feedback}{focusedSheet}
 </section>;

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
  <PortalShell title="My Colonies" icon="grid" actions={null} search={null} shortcuts={embedded?null:<PortalShortcutDock portal="colonies" scope={scope} label="My Colonies shortcuts" defaults={["bins","add","scan","schedule","history","population"]} features={[
   {id:"bins",label:"Colony Care",icon:"droplet",href:COLONY_WORKSPACE_HREFS.bins},
   {id:"add",label:"Add bin",icon:"bin",href:COLONY_WORKSPACE_HREFS.add},
   {id:"archived",label:"Archived",icon:"bin",onClick:()=>browse("archived")},
   {id:"scan",label:"Scan QR",icon:"qr",href:"/keeper/scan"},
   {id:"schedule",label:"Schedule",icon:"calendar",onClick:()=>open("schedule")},
   {id:"history",label:"History",icon:"note",onClick:()=>open("history")},
   {id:"population",label:"Population",icon:"community",href:COLONY_WORKSPACE_HREFS.population},
   {id:"notes",label:"Add note",icon:"note",onClick:()=>open("notes")},
   {id:"import",label:"Import",icon:"note",href:"/keeper/import"},
   {id:"index",label:"Index",icon:"leaf",href:"/ledger"}
  ]}/>}/>
  {workflow&&!anchor?<div ref={panel} id="colony-portal-workflow"><ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>setWorkflow(null)}/></div>:null}
  {feedback}{focusedSheet}

  {!embedded&&<PortalWidgetWorkspace portal="colonies" title="My Colonies" scope={scope} widgets={widgets} defaults={["overview","care","activity","population"]} introducedDefaults={["care","activity"]} legacyStorageKey={"podscape-manager-layout-v1:"+scope} retiredWidgetAliases={{stats:"overview",habitatPlanner:"substrate"}} inlineAfter={anchor} inlineContent={workflow&&anchor?<div ref={panel}><ManagerWorkflowPanel key={workflow+":"+workflowBin} mode={workflow} initialBinId={workflowBin} events={events} activityAvailable={activityAvailable} bins={managerBins} speciesOptions={speciesOptions} onClose={()=>{setWorkflow(null);setAnchor(null)}}/></div>:null}/>}
 </>;
}
