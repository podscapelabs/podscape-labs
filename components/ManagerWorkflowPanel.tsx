"use client";
import {careSelectionHref} from "@/lib/colony-workspace-navigation";
import {CARE_SCHEDULE_CHANGED} from "@/lib/care-schedule-date";
import {useRef,useState,useTransition} from "react";
import {useUnsavedBinChanges} from "./useUnsavedBinChanges";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {logKeeperEvent,logKeeperEventBatch,completeRoutineCare,undoKeeperEvent,undoKeeperEventBatch,updateEnclosureEssentials} from "@/app/keeper/actions";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import type {ManagerBin,ManagerEvent} from "./ManagerCareWidgets";
import {NewBinForm} from "@/app/keeper/new/NewBinForm";
import {KeeperCareSchedule} from "./KeeperCareSchedule";
import {ManagerActivityHistory} from "./ManagerActivityHistory";
import {FocusedColonySheet} from "./FocusedColonySheet";
import {PortalInlinePanel} from "./PortalInlinePanel";
import styles from "./ManagerWorkflowPanel.module.css";
import {routineCareTasks,careTasks,availableCareTargets,planRoutineCare,MAX_CARE_ENTRIES,type RoutineCareEntry} from "@/lib/quick-care-plan";
export type ManagerWorkflow="care"|"notes"|"population"|"bulk"|"add"|"schedule"|"history"|"colonies";
const taskOrder=[...routineCareTasks,"complete-all",careTasks[careTasks.length-1]] as const;
type UndoRecord={id:string;binId:string;label:string;previous?:string|null};
function mistReminder(id:string){try{const k="podscape-keeper-reminder-"+id,old=localStorage.getItem(k);if(!old)return undefined;const obj=JSON.parse(old);if(!Number.isInteger(obj.intervalDays))return undefined;const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");localStorage.setItem(k,JSON.stringify({...obj,lastMisted:day,updatedAt:now.toISOString()}));window.dispatchEvent(new Event(CARE_SCHEDULE_CHANGED));return old}catch{return undefined}}
function restoreReminder(id:string,value:string|null|undefined){if(value===undefined)return;try{const k="podscape-keeper-reminder-"+id;if(value===null)localStorage.removeItem(k);else localStorage.setItem(k,value);window.dispatchEvent(new Event(CARE_SCHEDULE_CHANGED));}catch{}}
export function ManagerWorkflowPanel({bins,mode:initialMode,onClose,initialBinId,initialBinIds,speciesOptions=[],onBinCreated,events=[],activityAvailable=true,onSwitchWorkflow,fixedBin:fixedBinProp=false,presentation="inline",onPopulationSaved,onCareFinished,initialLogged=[],onLoggedChange,onRequestSelection,onChangeSelection,onFastMutation}:{bins:ManagerBin[];mode:ManagerWorkflow;onClose:()=>void;initialBinId?:string|null;initialBinIds?:string[];speciesOptions?:{id:string;name:string;scientific:string;existingNames:string[]}[];onBinCreated?:()=>void;events?:ManagerEvent[];activityAvailable?:boolean;onSwitchWorkflow?:(mode:ManagerWorkflow,id?:string)=>void;fixedBin?:boolean;presentation?:"inline"|"sheet";onPopulationSaved?:(message:string,population?:{id:string;quantity:number;breeding:string;updatedAt:string})=>void;onCareFinished?:(message:string)=>void;initialLogged?:string[];onLoggedChange?:(logged:string[])=>void;onRequestSelection?:(binId:string)=>void;onChangeSelection?:()=>void;onFastMutation?:()=>void}){
 const [mode,setMode]=useState(initialMode);
 const initialBin=bins.find(item=>item.id===initialBinId);
 const directSelection=initialMode==="bulk"&&!!initialBinIds?.length;
 const fixedBin=fixedBinProp&&mode!=="bulk";
 const [pickerOpen,setPickerOpen]=useState(!fixedBin&&!directSelection);
 const router=useRouter(),[selected,setSelected]=useState(initialBin?.id||""),[query,setQuery]=useState(""),[note,setNote]=useState(""),[count,setCount]=useState(String(initialBin?.quantity??0)),[breeding,setBreeding]=useState(initialBin?.breeding||"unknown"),[ids,setIds]=useState<string[]>(()=>initialBinIds?[...new Set(initialBinIds)].filter(id=>bins.some(bin=>bin.id===id)).slice(0,500):initialBin?[initialBin.id]:[]),[pending,start]=useTransition(),[error,setError]=useState(""),[message,setMessage]=useState(""),[undo,setUndo]=useState<UndoRecord[]|null>(null),[logged,setLogged]=useState<string[]>(initialLogged),[confirm,setConfirm]=useState<{kind:string;label:string;ids:string[]}|null>(null);
 const matches=bins.filter(item=>[item.name,item.label,item.species,item.displayName,item.scientificName].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
 const matched=matches.length>40&&selected&&!matches.slice(0,40).some(item=>item.id===selected)?[...matches.slice(0,39),...matches.filter(item=>item.id===selected)]:matches.slice(0,40);
 // Do not log against a previously selected, now-hidden bin while filtering.
 const bin=matches.find(item=>item.id===selected);
 const selectedBin=bins.find(item=>item.id===selected);
 const saving=useRef(false);
 const sessionBaseline=useRef(initialLogged);
 const newlyLogged=logged.filter(key=>!sessionBaseline.current.includes(key));
 const updateLogged=(next:string[])=>{setLogged(next);onLoggedChange?.(next)};
 const [completeConfirm,setCompleteConfirm]=useState<RoutineCareEntry[]|null>(null);
 const [uncertain,setUncertain]=useState(false);
 const [savedPopulation,setSavedPopulation]=useState<{id:string;count:string;breeding:string}|null>(null);
 const baseline=savedPopulation?.id===selected?savedPopulation:null;
 const dirty=mode==="notes"?Boolean(note.trim()):mode==="population"&&!!selectedBin&&(count!==(baseline?.count??String(selectedBin.quantity))||breeding!==(baseline?.breeding??(selectedBin.breeding||"unknown")));
 useUnsavedBinChanges(dirty);
 const canDiscard=()=>!dirty||window.confirm("Discard your unsaved changes?");
 // The directory owns the refresh. Only confirmed writes update the session;
 // an interrupted request is never retried automatically.
 async function quickAction<T>(operation:string,input:unknown,fallback:()=>Promise<T>):Promise<T>{
  if(!onFastMutation)return fallback();
  onFastMutation();
  const response=await fetch("/api/keeper/quick-actions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({operation,input}),cache:"no-store",redirect:"error"});
  if(!response.ok)throw new Error("Quick action request failed");
  const result=await response.json();
  if(typeof result?.success!=="boolean")throw new Error("Invalid quick action response");
  return result as T;
 }
 const refreshAfterSave=()=>{if(!onFastMutation)router.refresh()};
 const close=()=>{if(!saving.current&&!pending&&canDiscard())onClose()};
 const selectedTargets=ids.filter(id=>bins.some(item=>item.id===id));
 const hiddenSelected=selectedTargets.filter(id=>!matches.some(item=>item.id===id)).length;
 const isCare=mode==="care"||mode==="bulk";
 const showPicker=!fixedBin&&!directSelection&&(presentation==="inline"||pickerOpen||(mode==="bulk"?!selectedTargets.length:!bin));
 const showActions=presentation==="inline"||!showPicker;
 const careTargets=mode==="bulk"?selectedTargets:bin?[bin.id]:[];
 const completePlan=planRoutineCare(careTargets,logged);
 const finishCare=()=>{if(pending||saving.current||confirm||completeConfirm)return;if(newlyLogged.length&&onCareFinished)onCareFinished(newlyLogged.length+" care "+(newlyLogged.length===1?"entry":"entries")+" recorded.");else onClose()};
 const title=mode==="schedule"?"Care Schedule":mode==="history"?"Care History":mode==="colonies"?"All Colonies":mode==="add"?"Add a Bin":mode==="care"?"Log care":mode==="notes"?"Add an observation":mode==="population"?(presentation==="sheet"?"Update population":"Colony details"):"Care for selected bins";
 function saveCare(kind:string,label:string,targets:string[],confirmed=false){
  if(!targets.length||pending||saving.current||uncertain)return;
  const pendingTargets=availableCareTargets(targets.filter(id=>bins.some(bin=>bin.id===id)),label,logged);
  if(!pendingTargets.length){setMessage(label+" already recorded for the selected bins in this session.");return}
  if(!confirmed&&pendingTargets.length>1){setConfirm({kind,label,ids:pendingTargets});return}
  setConfirm(null);setError("");setMessage("");
  saving.current=true;start(async()=>{try{
   let records:UndoRecord[]=[];
   if(pendingTargets.length===1&&!onFastMutation){const result=await logKeeperEvent({id:pendingTargets[0],kind,note:label});if(!result.success||!result.id){setError(result.error||"Save failed.");return}records=[{id:result.id,binId:pendingTargets[0],label,previous:label==="Misted"?mistReminder(pendingTargets[0]):undefined}]}else{
    const result=await quickAction("care",{ids:pendingTargets,kind,note:label},()=>logKeeperEventBatch({ids:pendingTargets,kind,note:label}));if(!result.success||!result.events){setError(result.error||"Bulk save failed.");return}records=result.events.map(item=>({id:item.id,binId:item.enclosureId,label,previous:label==="Misted"?mistReminder(item.enclosureId):undefined}));
   }
   setUndo(records);updateLogged([...logged,...records.map(item=>item.label+":"+item.binId)]);setMessage(label+" recorded for "+records.length+" "+(records.length===1?"bin":"bins")+".");refreshAfterSave();
  }catch{setUncertain(true);setError("Connection interrupted. Close and check your care history before retrying.")}finally{saving.current=false}});
 }
 function saveCompleteCare(entries:RoutineCareEntry[]){
  if(!entries.length||entries.length>MAX_CARE_ENTRIES||pending||saving.current||uncertain)return;
  setCompleteConfirm(null);setError("");setMessage("");saving.current=true;
  start(async()=>{try{
   const result=await quickAction("complete",{entries},()=>completeRoutineCare({entries}));
   if(!result.success||!result.events){setUncertain(true);setError(result.error||"Could not confirm care. Check history before retrying.");return;}
   const records=result.events.map(item=>({id:item.id,binId:item.enclosureId,label:item.label,previous:item.label==="Misted"?mistReminder(item.enclosureId):undefined}));
   setUndo(records);updateLogged([...logged,...records.map(item=>item.label+":"+item.binId)]);setMessage(records.length+" remaining care activities recorded.");refreshAfterSave();
  }catch{setUncertain(true);setError("Connection interrupted. Close and check your care history before retrying.")}finally{saving.current=false}});
 }
 function undoCare(){
  if(!undo?.length||pending||saving.current)return;const records=undo;saving.current=true;
  start(async()=>{try{const result=records.length===1?await quickAction("undo",{id:records[0].id,enclosureId:records[0].binId},()=>undoKeeperEvent({id:records[0].id,enclosureId:records[0].binId})):await quickAction("undoBatch",{eventIds:records.map(item=>item.id)},()=>undoKeeperEventBatch({eventIds:records.map(item=>item.id)}));if(!result.success){setError(result.error||"Undo failed.");return}for(const item of records)restoreReminder(item.binId,item.previous);updateLogged(logged.filter(key=>!records.some(item=>key===item.label+":"+item.binId)));setUndo(null);setError("");setMessage("Care action undone.");refreshAfterSave()}catch{setError("Undo failed. Check your care history.")}finally{saving.current=false}});
 }
 function saveNote(){if(!bin||!note.trim()||pending||saving.current)return;saving.current=true;start(async()=>{try{const result=await logKeeperEvent({id:bin.id,kind:"observation",note:note.trim()});if(!result.success){setError(result.error||"Save failed.");return}setNote("");setMessage("Observation saved.");setError("");refreshAfterSave()}catch{setError("Connection interrupted. Check observations before retrying.")}finally{saving.current=false}})}
 function saveCount(){if(!bin||!/^\d+$/.test(count)||Number(count)>99999||pending||saving.current)return;saving.current=true;start(async()=>{try{const result=await quickAction("population",{id:bin.id,quantity:Number(count),breeding},()=>updateEnclosureEssentials({id:bin.id,quantity:Number(count),breeding}));if(!result.success){setError(result.error||"Save failed.");return}setSavedPopulation({id:bin.id,count,breeding});setMessage("Colony details updated.");setError("");refreshAfterSave();onPopulationSaved?.("Population updated for "+bin.displayName+".",result.updatedAt?{id:bin.id,quantity:Number(count),breeding,updatedAt:result.updatedAt}:undefined)}catch{setError("Save interrupted. Check the bin before retrying.")}finally{saving.current=false}})}
 const Container=presentation==="sheet"?FocusedColonySheet:PortalInlinePanel;
 const footer=presentation==="sheet"&&isCare?(mode==="bulk"&&showPicker?<button className={styles.continueCare} data-ps-action="primary" type="button" disabled={pending||!selectedTargets.length} onClick={()=>{setPickerOpen(false);setQuery("")}}>Continue with {selectedTargets.length} {selectedTargets.length===1?"bin":"bins"}</button>:<div className={styles.finishCare}><span role="status">{newlyLogged.length?newlyLogged.length+" recorded in this round":"Activities save when tapped"}</span><button data-ps-action="primary" type="button" disabled={pending||!!confirm||!!completeConfirm} onClick={finishCare}>{pending?"Saving…":"Done"}</button></div>):undefined;
 return <Container title={title} onClose={close} disabled={pending} dirty={dirty} saving={pending} {...(footer?{footer}:{})}>
 {(mode==="care"||mode==="bulk")&&!fixedBin&&!directSelection?<div className={presentation==="sheet"?styles.modeTabs:styles.selectTools} role="group" aria-label="Care mode">{(["care","bulk"] as const).map(next=><button key={next} type="button" aria-pressed={mode===next} disabled={pending||!!confirm||!!completeConfirm||uncertain} onClick={()=>{if(saving.current||mode===next)return;if(next==="bulk"&&selected)setIds(old=>old.length?old:[selected]);if(next==="care"&&ids.length===1)setSelected(ids[0]);setMode(next);setPickerOpen(true);setError("")}}>{next==="care"?"Single bin":"Multiple bins"}</button>)}</div>:null}
 {mode==="schedule"?<KeeperCareSchedule bins={bins.map(bin=>({id:bin.id,name:bin.binDetail||bin.name,species:bin.displayName,label:bin.label}))} embedded/>
 :mode==="history"?<ManagerActivityHistory events={events} unavailable={!activityAvailable} embedded/>
 :mode==="colonies"?<div className={styles.colonyDirectory}>
  <label className={styles.search}>Find a colony<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search species, bin or location…" autoComplete="off"/></label>
  <p className={styles.footer}>{matches.length} {matches.length===1?"bin":"bins"} found · Select a bin for quick care, or open its full record.</p>
  <div className={styles.binList} role="group" aria-label="Your colonies">
  {matched.map(item=><div key={item.id} className={styles.colonyRow}>
    <span><strong>{item.displayName}</strong><small>{item.scientificName}</small><small>{[item.binDetail,item.label].filter(Boolean).join(" · ")}</small></span>
    <div className={styles.colonyActions}><button type="button" onClick={()=>onSwitchWorkflow?.("care",item.id)} aria-label={"Log care for "+item.displayName}>Care</button><button type="button" onClick={()=>router.push("/keeper/"+item.id)} aria-label={"Open full record for "+item.displayName}>Details</button></div>
  </div>)}
  {!matched.length?<p className={styles.noMatches}>No bins match this search.</p>:null}
  </div>
  {matches.length>40?<p className={styles.noMatches}>Showing 40 bins. Search to narrow the results.</p>:null}
 </div>
 :null}
 {mode==="add"?<div className={styles.addBinContent}>{speciesOptions.length?<NewBinForm species={speciesOptions} embedded onCreated={ids=>{onBinCreated?.();onClose();if(ids.length===1)router.push("/keeper/"+ids[0]+"?created=1")}}/>:<p>No published species are available right now. <Link href="/ledger">Explore Index →</Link></p>}</div>:mode==="schedule"||mode==="history"||mode==="colonies"?null:!bins.length?<p>No active bins. <Link href="/keeper/new">Create your first bin →</Link></p>:<>
 {showPicker?<><label className={styles.search}>Find a bin<input type="search" value={query} disabled={pending} onChange={e=>{setQuery(e.target.value);setConfirm(null)}} placeholder="Species, name or location…"/></label>
 {mode==="bulk"?<><div className={styles.selectTools}><button type="button" disabled={pending} onClick={()=>{setConfirm(null);setIds(bins.slice(0,500).map(item=>item.id))}}>Select all bins</button><button type="button" disabled={pending} onClick={()=>{setConfirm(null);setIds([])}}>Clear</button><button type="button" disabled={pending} onClick={()=>{setConfirm(null);setIds(matches.slice(0,500).map(item=>item.id))}}>Select matching</button><span role="status">{selectedTargets.length} selected{hiddenSelected?` · ${hiddenSelected} outside current search`:""} · Max 500</span></div><div className={styles.binList+" "+(presentation==="sheet"?styles.sheetBinList:"")} role="group" aria-label="Select bins">{matched.map(item=><label key={item.id} className={styles.checkBin}><input type="checkbox" checked={ids.includes(item.id)} disabled={pending} onChange={e=>{setConfirm(null);setIds(old=>e.target.checked?[...old,item.id].slice(0,500):old.filter(id=>id!==item.id))}}/><span><strong>{item.displayName}</strong><small>{[item.scientificName,item.binDetail].filter(Boolean).join(" · ")}</small></span></label>)}</div></>:<div className={styles.binList+" "+(presentation==="sheet"?styles.sheetBinList:"")} role="group" aria-label="Choose bin">{matched.map(item=><button key={item.id} type="button" className={selected===item.id?styles.selectedBin:styles.binOption} disabled={pending} onClick={()=>{if(selected===item.id){if(presentation==="sheet"){setPickerOpen(false);setQuery("")}return}if(!canDiscard())return;setSavedPopulation(null);setSelected(item.id);setCount(String(item.quantity));setBreeding(item.breeding||"unknown");setNote("");setMessage("");setError("");if(presentation==="sheet"){setPickerOpen(false);setQuery("")}}} aria-pressed={selected===item.id}><span><strong>{item.displayName}</strong><small>{item.scientificName}</small><small>{[item.binDetail,item.label].filter(Boolean).join(" · ")}</small></span>{selected===item.id?<PodscapeLineIcon name="check"/>:null}</button>)}</div>}
 {matched.length===0?<p className={styles.noMatches}>No bins match this search.</p>:matches.length>40?<p className={styles.noMatches} role="status">Showing 40 of {matches.length} bins. Search to narrow the list{mode==="bulk"?"; Select matching includes up to 500 bins.":"."}</p>:null}
 {presentation==="inline"&&mode!=="bulk"&&matches.length>0&&!bin?<p className={styles.noMatches} role="status">{selected?"Your selected bin is outside this search. Choose a matching bin.":"Choose a bin to begin."}</p>:null}
 {presentation==="inline"&&mode!=="bulk"&&bin?<div className={styles.selectedSummary}><PodscapeLineIcon name="check"/><span><strong>{bin.displayName}</strong><small>{[bin.binDetail,bin.label].filter(Boolean).join(" · ")} · {bin.quantity} recorded</small></span><Link href={"/keeper/"+bin.id}>Details →</Link></div>:null}
 </>:null}
 {presentation==="sheet"&&!showPicker&&mode!=="bulk"&&bin?<div className={styles.targetSummary}><strong>{bin.displayName}</strong><small>{[bin.binDetail,bin.label].filter(Boolean).join(" · ")||bin.scientificName}</small>{!fixedBin?<button data-ps-action="text" type="button" disabled={pending} onClick={()=>{if(canDiscard()){setCount(baseline?.count??String(bin.quantity));setBreeding(baseline?.breeding??(bin.breeding||"unknown"));setNote("");setPickerOpen(true);setQuery("")}}}>Change bin</button>:null}</div>:null}
 {presentation==="sheet"&&!showPicker&&mode==="bulk"?<div className={styles.targetSummary}><strong>{selectedTargets.length} selected {selectedTargets.length===1?"bin":"bins"}</strong><small>{selectedTargets.slice(0,3).map(id=>{const item=bins.find(bin=>bin.id===id);return item?[item.displayName,item.binDetail].filter(Boolean).join(" · "):""}).join(" / ")}{selectedTargets.length>3?" + "+(selectedTargets.length-3)+" more":""}</small><button data-ps-action="text" type="button" disabled={pending||!!confirm||!!completeConfirm||(directSelection&&newlyLogged.length>0)} onClick={()=>directSelection?(onChangeSelection??close)():setPickerOpen(true)}>Change selection</button></div>:null}
 {presentation==="sheet"&&isCare&&showActions?<p className={styles.sheetHint}>Tap an activity to record it.</p>:null}
 {isCare&&showActions?<><div className={styles.tasks}>{taskOrder.map(task=>task==="complete-all"?<button className={styles.completeAll} key={task} type="button" aria-label="Complete all routine care" disabled={pending||!!confirm||!!completeConfirm||uncertain||!completePlan.length||completePlan.length>MAX_CARE_ENTRIES} onClick={()=>setCompleteConfirm(completePlan)}><PodscapeLineIcon name="check"/>Complete all</button>:(()=>{const remaining=availableCareTargets(careTargets,task.label,logged);const done=careTargets.length>0&&careTargets.every(id=>logged.includes(task.label+":"+id));return <button type="button" key={task.label} disabled={pending||!!confirm||!!completeConfirm||uncertain||!remaining.length} data-completed={done?"true":undefined} onClick={()=>saveCare(task.kind,task.label,careTargets)}><PodscapeLineIcon name={task.icon}/>{task.label}{done?" ✓":""}</button>})())}</div>
 {completePlan.length>MAX_CARE_ENTRIES?<p className={styles.footer}>Complete all supports up to 500 remaining activities at once. Choose fewer bins or record individual activities.</p>:null}
 </>:null}
 {completeConfirm?<div className={styles.confirm} role="alert"><p>Record {completeConfirm.length} remaining care {completeConfirm.length===1?"activity":"activities"} for {new Set(completeConfirm.map(item=>item.binId)).size} {new Set(completeConfirm.map(item=>item.binId)).size===1?"bin":"bins"}? This confirms misting, feeding, spot cleaning and leaf litter where not yet recorded. Only confirm care you performed.</p><button data-ps-action="secondary" type="button" onClick={()=>setCompleteConfirm(null)}>Cancel</button><button data-ps-action="primary" type="button" disabled={pending} onClick={()=>saveCompleteCare(completeConfirm)}>Confirm all</button></div>:null}
 {confirm?<div className={styles.confirm} role="alert"><p>Record “{confirm.label}” for {confirm.ids.length} selected bins?</p><button data-ps-action="secondary" type="button" onClick={()=>setConfirm(null)}>Cancel</button><button data-ps-action="primary" type="button" disabled={pending} onClick={()=>saveCare(confirm.kind,confirm.label,confirm.ids,true)}>Confirm care</button></div>:null}
 {mode==="notes"?<form className={styles.form} onSubmit={e=>{e.preventDefault();saveNote()}}><label>Observation<textarea required maxLength={1500} rows={3} disabled={pending} value={note} onChange={e=>setNote(e.target.value)} placeholder="New mancae, changes in activity, feeding observations…"/></label><button data-ps-action="primary" type="submit" disabled={pending||!bin||!note.trim()}>{pending?"Saving…":"Save observation"}</button></form>:null}
 {mode==="population"&&showActions?<form className={styles.form} onSubmit={e=>{e.preventDefault();saveCount()}}><label>Recorded population{presentation==="sheet"?<span className={styles.stepper}><button type="button" aria-label="Decrease population" disabled={pending||!/^\d+$/.test(count)||Number(count)<=0} onClick={()=>setCount(String(Math.max(0,Number(count)-1)))}>−</button><input aria-label="Recorded population" type="number" inputMode="numeric" min={0} max={99999} step={1} required disabled={pending} value={count} onChange={e=>setCount(e.target.value)}/><button type="button" aria-label="Increase population" disabled={pending||!/^\d+$/.test(count)||Number(count)>=99999} onClick={()=>setCount(String(Math.min(99999,Number(count)+1)))}>+</button></span>:<input type="number" min={0} max={99999} step={1} required disabled={pending} value={count} onChange={e=>setCount(e.target.value)}/>}</label><label>Breeding status<select disabled={pending} value={breeding} onChange={e=>setBreeding(e.target.value)}><option value="unknown">Unknown</option><option value="not-observed">Not observed</option><option value="observed">Observed</option><option value="active">Actively breeding</option></select></label><button data-ps-action="primary" type="submit" disabled={pending||!bin||!/^\d+$/.test(count)||Number(count)>99999}>{pending?"Saving…":presentation==="sheet"?"Save population":"Save colony details"}</button></form>:null}
 {pending?<p role="status" className={styles.footer}>Saving your changes…</p>:null}
 {message?<div className={styles.message} role="status">{message}{undo?<button data-ps-action="secondary" type="button" disabled={pending} onClick={undoCare}>Undo</button>:null}</div>:null}
 {error?<p role="alert" className={styles.error}>{error}</p>:null}
 {presentation==="sheet"&&mode==="care"&&fixedBin&&bin&&!logged.length?<button className={styles.multiCare} type="button" disabled={pending||!!confirm||!!completeConfirm||uncertain} onClick={()=>{if(saving.current)return;if(onRequestSelection){onRequestSelection(bin.id);return}onClose();router.push(careSelectionHref(bin.id));}}>Care for multiple bins →</button>:null}
 {!fixedBin&&presentation==="inline"?<p className={styles.footer}><Link href="/keeper/collection?view=active">Colony Care →</Link></p>:null}
 </>}
 </Container>;
}
