"use client";
import {canLeaveInlineWorkflow} from "@/components/inline-workflow-guard";

import {useEffect,useRef,useState,useTransition,type FormEvent,type ReactNode} from "react";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {PodscapeInfoDialog} from "@/components/PodscapeInfoDialog";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {CollectionMarketValue} from "@/components/CollectionMarketValue";
import {WidgetMetric,WidgetBulletin} from "@/components/WidgetGrid";
import {SubstrateCalculatorWidget} from "@/components/InteractiveWidgets";
import {widgetMatchesSearch} from "@/components/widget-library-search";
import {binDisplayName} from "@/lib/bin-identity";
import shell from "@/components/PortalShell.module.css";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {logKeeperEvent,undoKeeperEvent} from "@/app/keeper/actions";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {BinSwitcher,type SwitchableBin} from "@/components/BinSwitcher";
import {useUnsavedBinChanges} from "@/components/useUnsavedBinChanges";
import {binCardIdentity} from "@/lib/bin-identity";
import {ManagerWorkflowPanel,type ManagerWorkflow} from "@/components/ManagerWorkflowPanel";
import type {ManagerBin} from "@/components/ManagerCareWidgets";
import {KeeperControls} from "@/components/KeeperWorkspace";
import type {Enclosure} from "@/lib/keeper";
import {BinLifecycleControls} from "@/components/BinLifecycleControls";
import styles from "./ColonyWorkspace.module.css";

type CareEvent={id:string;kind:string;note:string;createdAt:string;quantityChange:number|null};
type Colony={id:string;name:string;label:string;species:string;scientificName:string;speciesId:string;image:string|null;status:string;breeding:string;quantity:number;archived:boolean;enclosureType:string};
function dayLabel(timestamp:string){
 const d=new Date(timestamp);
 return Number.isNaN(d.getTime())?"Date unavailable":d.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
export function ColonyWorkspace({entry,colony,initialEvents,careDates,initialPanel,referenceUrl,scope,navigationBins=[],speciesBins=[],created=false,photoGallery}:{
 entry:Enclosure;colony:Colony;initialEvents:CareEvent[];careDates:Record<string,string>;initialPanel?:string;referenceUrl?:string;scope:string;navigationBins?:SwitchableBin[];speciesBins?:Enclosure[];created?:boolean;photoGallery?:ReactNode
}){
 const router=useRouter();
 const manageMenu=useRef<HTMLDetailsElement>(null);
 const closeManage=()=>{if(manageMenu.current){manageMenu.current.open=false;manageMenu.current.querySelector("summary")?.focus();}};
 const [events,setEvents]=useState(initialEvents);
 useEffect(()=>setEvents(initialEvents),[initialEvents]);
 const [query,setQuery]=useState("");
 const [photosOpen,setPhotosOpen]=useState(false);
 const [pending,start]=useTransition();
 const [observation,setObservation]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [lastSaved,setLastSaved]=useState<string|null>(null);
 const [undoing,setUndoing]=useState(false);
 const [inlineWorkflow,setInlineWorkflow]=useState<ManagerWorkflow|"details"|null>(null);
 const [notesOpen,setNotesOpen]=useState(initialPanel==="observation"&&!colony.archived);
 useUnsavedBinChanges(Boolean(observation.trim()));
 const id=encodeURIComponent(colony.id);
 const detailsUrl="/keeper/"+id+"/details";
 const historyUrl="/keeper/"+id+"/history";
 const scheduleUrl=detailsUrl+"?panel=care#care-reminders";
 const lastMisted=events.find(x=>x.note==="Misted")?.createdAt||careDates.Misted;
 const lastFed=events.find(x=>x.note==="Fed")?.createdAt||careDates.Fed;
 const latestObservation=events.find(x=>x.kind==="observation");
 function recordObservation(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const note=observation.trim();
  if(!note||pending||undoing||colony.archived)return;
  setError("");setMessage("");
  start(async()=>{
   try{
    const result=await logKeeperEvent({id:colony.id,kind:"observation",note});
    if(!result.success||!result.id){setError(result.error||"Unable to save note.");return;}
    const createdAt=new Date().toISOString();
    setEvents(old=>[{id:result.id!,kind:"observation",note,createdAt,quantityChange:null},...old]);
    setLastSaved(result.id);setObservation("");setMessage("Note saved to this colony.");
    setNotesOpen(false);router.refresh();
   }catch{setError("Unable to save note. Please retry.");}
  });
 }
 async function undo(){
  if(!lastSaved||pending||undoing)return;
  setUndoing(true);setError("");
  try{
   const result=await undoKeeperEvent({id:lastSaved,enclosureId:colony.id});
   if(!result.success){setError(result.error||"Could not undo note.");return;}
   setEvents(old=>old.filter(x=>x.id!==lastSaved));setLastSaved(null);setMessage("Note removed.");
   router.refresh();
  }catch{setError("Could not undo. Your record may still be saved.");}
  finally{setUndoing(false);}
 }
 const richWidgets={
  care:<section className={styles.widgetPanel} aria-label="Care at a glance">
    <div className={styles.sectionTitle}><div><p>CARE & ROUTINES</p><h2>Care at a glance</h2></div>{!colony.archived?<button data-ps-action="text" type="button" onClick={()=>openInline("care")}>Log care →</button>:<span className={styles.readOnlyLabel}>Archived</span>}</div>
    <div className={styles.miniMetrics}>
      <div><span>Last misted</span><strong>{lastMisted?dayLabel(lastMisted):"Not logged"}</strong></div>
      <div><span>Last fed</span><strong>{lastFed?dayLabel(lastFed):"Not logged"}</strong></div>
    </div>
    {!colony.archived?<button data-ps-action="text" type="button" onClick={()=>openInline("schedule")}>Manage schedule →</button>:<p className={styles.dataHint}>This archived colony is read-only for care logging.</p>}
   </section>,
  population:<section className={styles.widgetPanel} aria-label="Population and breeding">
    <div className={styles.sectionTitle}><div><p>COLONY RECORDS</p><h2>Population & breeding</h2></div>{colony.archived?<Link href={detailsUrl}>Details →</Link>:<button data-ps-action="text" type="button" onClick={()=>openInline("population")}>Update →</button>}</div>
    <div className={styles.miniMetrics}>
      <div><span>Recorded population</span><strong>~{colony.quantity.toLocaleString()}</strong></div>
      <div><span>Breeding</span><strong>{colony.breeding.replaceAll("-"," ")}</strong></div>
    </div>
    <p className={styles.dataHint}>Values come from your saved colony record, not automatic estimates.</p>
   </section>,
  environment:<section className={styles.widgetPanel} aria-label="Enclosure and environment">
    <div className={styles.sectionTitle}><div><p>COLONY SETUP</p><h2>Enclosure & environment</h2></div><button data-ps-action="text" type="button" onClick={()=>openInline("details")}>Edit →</button></div>
    <div className={styles.factList}>
     <div><span>Enclosure</span><strong>{colony.enclosureType||"Not recorded"}</strong></div>
     <div><span>Location</span><strong>{colony.label||"Not assigned"}</strong></div>
     <div><span>Status</span><strong>{colony.status.replaceAll("-"," ")}</strong></div>
    </div>
    <p className={styles.dataHint}>Recorded setup only. No live humidity or temperature readings.</p>
   </section>,
  observations:<section className={styles.widgetPanel} aria-label="Colony observations">
   <div className={styles.sectionTitle}><div><p>YOUR NOTES</p><h2>Observations</h2></div><Link href={"/keeper/"+id+"/history"}>All notes →</Link></div>
   {latestObservation?<div className={styles.latestNote}>
    <strong>Latest note</strong><p>{latestObservation.note}</p>
   </div>:<p className={styles.empty}>Nothing noted yet. Keep an eye on your colony and record what you see.</p>}
   {!colony.archived?<div className={styles.noteToggle}><button type="button" onClick={()=>openNote()}>Add an observation ↑</button></div>:null}
   </section>,
  activity:<section className={styles.widgetPanel} aria-label="Recent colony activity">
    <div className={styles.sectionTitle}><div><p>CARE HISTORY</p><h2>Recent care</h2></div><Link href={"/keeper/"+id+"/history"}>Full history →</Link></div>
    {events.length?<div className={styles.historyList}>{events.slice(0,3).map(event=><div key={event.id}><span><strong>{event.note||event.kind.replaceAll("-"," ")}</strong><small>{event.kind.replaceAll("-"," ")}</small></span><time dateTime={event.createdAt}>{dayLabel(event.createdAt)}</time></div>)}</div>:<p className={styles.empty}>No entries yet. Record care to start your colony history.</p>}
   </section>
 };
 const legacyScope=scope+":"+colony.id;
 const navigate=(href:string)=>{if(pending||undoing||!canLeaveInlineWorkflow())return;if(observation.trim()&&!window.confirm("Leave this bin without saving your observation?"))return;router.push(href)};
 const openNote=()=>{if(pending||undoing||!canLeaveInlineWorkflow())return;closeManage();setInlineWorkflow(null);setNotesOpen(true);requestAnimationFrame(()=>document.getElementById("colony-note-panel")?.scrollIntoView({block:"center"}))};
 const openPhotos=()=>{
  const gallery=document.querySelector<HTMLElement>('[data-workspace-scope="colony"][data-workspace-block="photos"]');
  if(gallery){gallery.scrollIntoView({block:"center"});gallery.querySelector<HTMLElement>("button, a")?.focus({preventScroll:true});}
  else setPhotosOpen(true);
 };
 const inlineBin:ManagerBin={id:colony.id,name:colony.name,label:colony.label,species:colony.species,displayName:colony.species,scientificName:colony.scientificName,binDetail:colony.name,quantity:colony.quantity,status:colony.status,breeding:colony.breeding,createdAt:"",updatedAt:""};
 const inlineEvents=events.map(e=>({...e,enclosureId:colony.id,enclosureName:colony.name}));
 const openInline=(mode:ManagerWorkflow|"details")=>{
  if(pending||undoing)return;
  if(inlineWorkflow===mode){document.getElementById("colony-inline-workflow")?.scrollIntoView({block:"nearest"});return;}
  if(colony.archived&&mode!=="history"){if(mode==="details")navigate(detailsUrl);else if(mode==="schedule")navigate(scheduleUrl);return;}
  if(!canLeaveInlineWorkflow()||(observation.trim()&&!window.confirm("Discard your unsaved observation?")))return;
  closeManage();setNotesOpen(false);setObservation("");setInlineWorkflow(mode);
  requestAnimationFrame(()=>document.getElementById("colony-inline-workflow")?.scrollIntoView({block:"nearest"}));
 };
 const features:PortalShortcut[]=[
 {id:"care",label:"Care",icon:"droplet",disabled:colony.archived,onClick:()=>openInline("care")},
 {id:"note",label:"Note",icon:"note",disabled:colony.archived,onClick:openNote},
 {id:"qr",label:"QR Label",icon:"qr",disabled:colony.archived,onClick:()=>navigate("/keeper/qr?bin="+id)},
 {id:"schedule",label:"Schedule",icon:"calendar",onClick:()=>{if(colony.archived)navigate(scheduleUrl);else openInline("schedule")}},
 {id:"population",label:"Population",icon:"community",disabled:colony.archived,onClick:()=>openInline("population")},
 {id:"details",label:"Details",icon:"edit",onClick:()=>openInline("details")},
 {id:"market",label:"Prices",icon:"market",disabled:!referenceUrl,onClick:()=>navigate("/market?species="+encodeURIComponent(colony.speciesId))},
 {id:"history",label:"History",icon:"calendar",onClick:()=>openInline("history")},
 {id:"species",label:"Species",icon:"leaf",disabled:!referenceUrl,onClick:()=>{if(referenceUrl)navigate(referenceUrl)}},
 {id:"photos",label:"Photos",icon:"camera",disabled:!photoGallery,onClick:openPhotos},
 {id:"manager",label:"Manager",icon:"jar",onClick:()=>navigate("/keeper")},
 {id:"colonies",label:"Colonies",icon:"grid",onClick:()=>navigate("/keeper/collection")},
 {id:"guides",label:"Guides",icon:"book",onClick:()=>navigate("/field-guide")}
 ];
 const matchingBins=navigationBins.filter(bin=>widgetMatchesSearch(query,bin.name,bin.species,bin.label));
 const widgets:PortalGridWidget[]=[
 ...(referenceUrl&&!colony.archived?[{id:"colonyMarketValue",title:"Individual Bin Value",icon:"market" as const,render:(size:"small"|"medium"|"large")=><CollectionMarketValue bins={[entry]} size={size} scope={scope} title="Individual Bin Value"/>}]:[]),
 ...(referenceUrl&&!colony.archived&&speciesBins.length>1?[{id:"speciesTotalValue",title:"Species Total Value",icon:"market" as const,render:(size:"small"|"medium"|"large")=><CollectionMarketValue bins={speciesBins.map(bin=>bin.id===entry.id?entry:bin)} size={size} scope={scope} title="Species Total Value"/>}]:[]),
 {id:"care",title:"Care at a glance",icon:"droplet",render:size=>size==="large"?richWidgets.care:<WidgetMetric title="Care at a glance" icon="droplet" metrics={size==="small"?[{label:"Last misted",value:lastMisted?dayLabel(lastMisted):"Not logged"}]:[{label:"Last misted",value:lastMisted?dayLabel(lastMisted):"Not logged"},{label:"Last fed",value:lastFed?dayLabel(lastFed):"Not logged"}]} onAction={()=>openInline(colony.archived?"history":"care")} action={colony.archived?"History":"Care"}/>},
 {id:"population",title:"Population & breeding",icon:"jar",render:size=>size==="large"?richWidgets.population:<WidgetMetric title="Population & breeding" icon="jar" metrics={[{label:"Recorded population",value:"~"+colony.quantity.toLocaleString("en-CA")},...(size==="medium"?[{label:"Breeding",value:colony.breeding.replaceAll("-"," ")}]:[])]} href={colony.archived?detailsUrl:undefined} onAction={colony.archived?undefined:()=>openInline("population")} action={colony.archived?"Details":"Update"}/>},
 {id:"environment",title:"Enclosure & environment",icon:"leaf",render:size=>size==="large"?richWidgets.environment:<WidgetMetric title="Enclosure & environment" icon="leaf" metrics={[{label:"Enclosure",value:colony.enclosureType||"Not recorded"},...(size==="medium"?[{label:"Location",value:colony.label||"Not assigned"}]:[])]} onAction={()=>openInline("details")} action="Details"/>},
 {id:"observations",title:"Colony notes",icon:"note",render:size=>size==="large"?richWidgets.observations:<WidgetBulletin title="Colony notes" icon="note" headline={latestObservation?.note||"No observations recorded"} label={size==="medium"&&latestObservation?dayLabel(latestObservation.createdAt):undefined} href={historyUrl} onAction={()=>openInline("history")} action="Notes"/>},
 {id:"activity",title:"Recent care",icon:"calendar",render:size=>size==="large"?richWidgets.activity:<WidgetBulletin title="Recent care" icon="calendar" headline={events[0]?.note||events[0]?.kind||"No activity recorded"} label={size==="medium"&&events[0]?dayLabel(events[0].createdAt):undefined} href={historyUrl} onAction={()=>openInline("history")} action="History"/>},
 {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <SubstrateCalculatorWidget size={size}/>},
 {id:"photos",title:"Photo Gallery",icon:"camera",render:()=>photoGallery||<section className={styles.widgetPanel}><h2>Photo Gallery</h2><p>Link a species to view its photos.</p></section>}
 ];
 return <div className={styles.root}>
  <PortalShell title={colony.species} icon="jar" destination={<><h1>{referenceUrl?<button className={styles.speciesTitleLink} type="button" onClick={()=>navigate(referenceUrl)} aria-label={"Open species profile for "+colony.species}>{colony.species}<PodscapeLineIcon name="arrow-right"/></button>:colony.species}</h1><p>{[colony.scientificName,binCardIdentity({name:colony.name,label:colony.label},{commonName:colony.species,scientificName:colony.scientificName}).binName,colony.label,colony.archived?"Archived":colony.status.replaceAll("-"," ")].filter(Boolean).join(" · ")}</p></>}
  search={<form role="search" className={shell.searchField} onSubmit={e=>{e.preventDefault();if(query.trim()&&matchingBins.length===1)navigate("/keeper/"+matchingBins[0].id)}}><PodscapeLineIcon name="search"/><input aria-label="Find a colony" placeholder="Find a colony…" type="search" value={query} onChange={e=>setQuery(e.target.value)}/><button type="submit" aria-label="Find colony"><PodscapeLineIcon name="arrow-right"/></button></form>}
  shortcuts={<PortalShortcutDock portal="colony" scope={scope} label="Colony shortcuts" features={features} defaults={["care","note","schedule","details","history","qr"]}/>}/>
  {!query.trim()&&navigationBins.length>1&&!colony.archived?<BinSwitcher bins={navigationBins} currentId={colony.id} disabled={pending||undoing} onSelect={nextId=>navigate("/keeper/"+nextId)}/>:null}
  {query.trim()?<section className={shell.results} aria-label="Matching colonies"><p>{matchingBins.length} matching colonies</p>{matchingBins.map(bin=><button className={styles.colonyResult} type="button" key={bin.id} onClick={()=>navigate("/keeper/"+bin.id)}>{binDisplayName(bin,bin.species)}</button>)}{!matchingBins.length?<p>No matching active colonies.</p>:null}</section>:null}
  {created?<p className={styles.notice} role="status">Bin created. You’re ready to record care.</p>:null}
  <div className={styles.portalTools}><button type="button" onClick={()=>navigate("/keeper/collection")}>← My Colonies</button><details ref={manageMenu} className={styles.manageMenu} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();closeManage();}}}><summary><PodscapeLineIcon name="menu"/> Manage bin</summary><div className={styles.managePanel}><div className={styles.sectionTitle}><strong>Manage bin</strong><button type="button" data-ps-action="icon" aria-label="Close manage bin" onClick={closeManage}><PodscapeLineIcon name="close"/></button></div><nav className={styles.manageActions} aria-label="Essential colony actions">{!colony.archived?<><button type="button" onClick={()=>openInline("care")}>Quick care</button><button type="button" onClick={openNote}>Add observation</button></>:null}<button type="button" onClick={()=>openInline("details")}>Edit details</button><button type="button" onClick={()=>openInline("history")}>Recent history</button><button type="button" onClick={()=>openInline("schedule")}>Care schedule</button>{!colony.archived?<Link href={"/keeper/qr?bin="+id}>QR label</Link>:null}</nav><p>Archiving keeps your records. Deleting permanently removes this bin and its care history.</p><BinLifecycleControls id={colony.id} name={colony.name} speciesId={colony.speciesId} archived={colony.archived} compact/></div></details></div>
  {notesOpen&&!colony.archived?<section className={styles.quickObservation} id="colony-note-panel" aria-label="Quick colony observation">
    <div><strong>New observation · {colony.species}</strong><button data-ps-action="icon" type="button" onClick={()=>{if(pending||undoing)return;if(observation.trim()&&!window.confirm("Discard your unsaved observation?"))return;setObservation("");setNotesOpen(false)}} aria-label="Close observation editor"><PodscapeLineIcon name="close"/></button></div>
    <form className={styles.noteForm} id="colony-note-editor" onSubmit={recordObservation}>
     <label htmlFor="colony-observation">What did you notice?</label>
     <textarea id="colony-observation" rows={3} maxLength={1500} placeholder="New mancae, changes in activity, feeding observations…" value={observation} onChange={e=>setObservation(e.target.value)} required/>
     <button data-ps-action="primary" type="submit" disabled={pending||undoing||!observation.trim()}>{pending?"Saving…":"Save observation"}</button>
    </form>
   </section>:null}
   {error?<p className={styles.warning} role="alert">{error}</p>:null}
   {message?<div className={styles.notice} role="status"><span>{message}</span>{lastSaved?<button type="button" onClick={undo} disabled={undoing||pending}>{undoing?"Undoing…":"Undo"}</button>:null}</div>:null}
  {colony.archived?<div className={styles.archivedNotice} role="status"><strong>Archived colony</strong><span>Your records are available to review. Restore this colony from Settings before recording new care.</span><Link href={"/keeper/"+id+"/details"}>Open settings →</Link></div>:null}
  {inlineWorkflow?<div id="colony-inline-workflow">{inlineWorkflow==="details"?<section className={styles.quickObservation} aria-label="Edit bin details"><div><strong>Edit bin details</strong><button data-ps-action="icon" type="button" onClick={()=>{if(canLeaveInlineWorkflow())setInlineWorkflow(null)}} aria-label="Close bin details"><PodscapeLineIcon name="close"/></button></div><KeeperControls entry={entry} showLogForm={false}/></section>:<ManagerWorkflowPanel key={inlineWorkflow} mode={inlineWorkflow} bins={colony.archived?[]:[inlineBin]} events={inlineEvents} initialBinId={colony.id} fixedBin onClose={()=>setInlineWorkflow(null)}/>}
    {inlineWorkflow==="history"?<Link href={historyUrl} data-ps-action="text">Full history →</Link>:null}</div>:null}
  <PortalWidgetWorkspace portal="colony" title="Colony" scope={scope} widgets={widgets} defaults={["care","population","observations","activity"]} legacyStorageKey={"podscape-colony-dashboard-v1:"+legacyScope}/>
  {photosOpen&&photoGallery?<PodscapeInfoDialog title={colony.species} eyebrow="COLONY PHOTOS" icon="camera" onClose={()=>setPhotosOpen(false)}>{photoGallery}</PodscapeInfoDialog>:null}
 </div>;
}
