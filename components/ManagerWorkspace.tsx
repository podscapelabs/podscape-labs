"use client";
import {Fragment} from "react";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {WidgetLibraryHeading} from "@/components/WidgetLibraryChrome";

import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {managerCollectionHref,type ManagerView} from "@/lib/manager-views";
import {shortcutDisplayLabel} from "./shortcut-display";
import {useShortcutEditor} from "./useShortcutEditor";
import {moveNavigationSlot} from "./navigation-customization";
import {HomeCanvasEditContext} from "./HomeCanvasEditContext";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import styles from "@/app/keeper/page.module.css";
import homeStyles from "./PodscapeHome.module.css";
import {moveBlock,dropBlock,uniqueAllowed} from "./workspace-layout";
import {PortalShell} from "./PortalShell";
import {WorkspaceEditToolbar,WorkspaceEditBlock,useWorkspaceDrag} from "./WorkspaceEditCanvas";
import {QuickBinWidget,SubstrateCalculatorWidget,ColonyWatchWidget} from "./InteractiveWidgets";
import {WidgetGrid,WidgetMetric,useWidgetSizes,type WidgetSize} from "./WidgetGrid";
import {VisualWidgetGallery} from "./VisualWidgetGallery";
import {ManagerCareOverview,ManagerActivityFeed,ManagerInsights,type ManagerBin,type ManagerEvent} from "./ManagerCareWidgets";
import {ManagerWorkflowPanel,type ManagerWorkflow} from "./ManagerWorkflowPanel";
import {managerWidgetNames} from "./workspace-widget-labels";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "./WidgetLibraryFilter";
import {widgetMatchesSearch} from "./widget-library-search";
import {portalWidgetGroups,widgetAllowed,widgetGroup,widgetPurpose,widgetRequired} from "./workspace-widget-policy";
import {recordExperienceAction} from "./experience-achievements";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import {useWorkspaceEditorDialog} from "./useWorkspaceEditorDialog";
import {managerStorageKey} from "@/lib/ui-preferences";

type Section="hero"|"stats"|"care"|"tools"|"activity"|"enclosures"|"insights"|"quickBin"|"substrate"|"watch";
type Tool={id:string;label:string;href:string;icon:PodscapeIconName};
const defaults:Section[]=["hero","tools","care","enclosures","stats","activity","insights","quickBin","substrate","watch"];
const required:Section[]=["hero","tools"];
const labels:Record<Section,string>=managerWidgetNames;
const library:Tool[]=[
 {id:"scan",label:"Scan bin",href:"/keeper/scan",icon:"scan"},
 {id:"qr",label:"Create QR",href:"/keeper/qr",icon:"qr"},
 {id:"bulkqr",label:"Bulk QR labels",href:"/keeper/qr?mode=bulk",icon:"qr"},
 {id:"add",label:"Add bin",href:"/keeper/new",icon:"bin"},
 {id:"care",label:"Quick Care",href:"/keeper/scan?manual=1",icon:"droplet"},
 {id:"bulkcare",label:"Multi-care",href:"/keeper/scan?manual=1",icon:"community"},
 {id:"population",label:"Population",href:"/keeper/collection",icon:"community"},
 {id:"schedule",label:"Schedule",href:"/keeper?view=care&workflow=schedule",icon:"calendar"},
 {id:"notes",label:"Add note",href:"/keeper/collection?intent=notes",icon:"note"},
 {id:"colonies",label:"My Colonies",href:"/keeper/collection",icon:"jar"},
 {id:"history",label:"Care history",href:"/keeper?view=history",icon:"note"},
 {id:"archived",label:"Archived bins",href:"/keeper/collection?view=archived",icon:"bin"},
 {id:"saved",label:"Saved species",href:"/keeper/collection?view=saved",icon:"bookmark"},
 {id:"species",label:"Species in Index",href:"/ledger",icon:"leaf"},
 {id:"ledger",label:"Index",href:"/ledger",icon:"leaf"},
 {id:"guides",label:"Care Guides",href:"/field-guide",icon:"book"},
 {id:"import",label:"Import bins",href:"/keeper/import",icon:"grid"},
 {id:"photos",label:"Species photos",href:"/ledger",icon:"camera"}
];
type Layout={order:Section[];visible:Section[];tools:string[]};
const initial:Layout={order:defaults,visible:["hero","tools","care","activity"],tools:["care","colonies","scan","bulkcare","schedule","history"]};
const detailed:Layout={order:defaults,visible:[...defaults],tools:[...initial.tools]};
function normalize(value:unknown):Layout{
 if(!value||typeof value!=="object")return initial;
 const raw=value as Partial<Layout>;
 const previousDefault=["stats","care","tools","activity","enclosures","insights"];
 // Upgrade only untouched pre-redesign Manager layouts. Never overwrite intentional widget choices.
 const oldFullOrder=["hero","tools","enclosures","care","activity","stats","insights"];
 const oldFullVisible=["hero","tools","enclosures","care"];
 const recentlyIntroducedOrder=["hero","enclosures","care","stats","activity","tools","insights"];
 const recentlyIntroducedVisible=["hero","enclosures","care","stats"];
 if(Array.isArray(raw.order)&&Array.isArray(raw.visible)&&Array.isArray(raw.tools)&&
   (raw.order.join("|")===oldFullOrder.join("|")&&raw.visible.join("|")===oldFullVisible.join("|")||raw.order.join("|")===recentlyIntroducedOrder.join("|")&&raw.visible.join("|")===recentlyIntroducedVisible.join("|"))&&
   (raw.tools.join("|")==="scan|care|colonies|add|schedule|qr"||raw.tools.join("|")==="scan|add|colonies|schedule|qr|bulkqr"))return initial;
 const oldUntouched=Array.isArray(raw.order)&&raw.order.join("|")===previousDefault.join("|");
 const previousLaunchVisible=["stats","care","tools","activity","enclosures"];
 const previousCompactVisible=["tools","enclosures","care","activity","stats"];
 const untouchedVisibility=Array.isArray(raw.visible)&&[previousLaunchVisible,previousCompactVisible].some(items=>items.length===raw.visible!.length&&items.every(item=>raw.visible!.includes(item as Section)));
 const untouchedTools=Array.isArray(raw.tools)&&raw.tools.join("|")==="scan|qr|add|care|schedule|notes";
 const savedOrder=oldUntouched?[...defaults]:[...uniqueAllowed(Array.isArray(raw.order)?raw.order:[],defaults),...defaults].filter((v,i,a)=>a.indexOf(v)===i);
 const order:Section[]=["hero",...savedOrder.filter(v=>v!=="hero")];
 // Existing layouts keep their custom selections, but gain the new care/activity widgets on upgrade.
 const legacy=Array.isArray(raw.order)&&!raw.order.some(v=>v==="care"||v==="activity"||v==="insights");
 const visible=Array.isArray(raw.visible)?(oldUntouched&&untouchedVisibility?initial.visible:defaults.filter(v=>required.includes(v)||raw.visible!.includes(v)||(legacy&&(v==="care"||v==="activity")))):initial.visible;
 const tools=Array.isArray(raw.tools)?(oldUntouched&&untouchedTools?initial.tools:raw.tools.map(v=>v==="activity"?"history":v).filter(v=>library.some(t=>t.id===v)).filter((v,i,a)=>a.indexOf(v)===i).slice(0,6)):initial.tools;
 return {order,visible,tools:[...tools,...initial.tools.filter(id=>!tools.includes(id))].slice(0,6)};
}

function managerWorkflow(id:string):ManagerWorkflow|null{
 return id==="add"?"add":id==="schedule"?"schedule":id==="history"?"history":id==="colonies"?"colonies":id==="care"?"care":id==="notes"?"notes":id==="population"?"population":id==="bulkcare"?"bulk":null;
}
function ManagerQuickShortcuts({ids,change,primaryHref,canvasEditing,onWorkflow}:{ids:string[];change:(ids:string[])=>void;primaryHref:string;canvasEditing:boolean;onWorkflow:(mode:ManagerWorkflow)=>void}){
 const router=useRouter();
 const {editing,setEditing,selected,setSelected,handlers,done}=useShortcutEditor(ids,change,canvasEditing);
 const current=library.find(tool=>tool.id===ids[selected])||library[0];
 const pickerTools=library.filter(tool=>!["activity","photos"].includes(tool.id)||ids.includes(tool.id));
 const destination=(tool:Tool)=>tool.href;
 
 return <>
  {editing&&!canvasEditing?<div className={homeStyles.jiggleToolbar} role="region" aria-label="Customize Manager shortcuts">
    <span className={homeStyles.jiggleHint}><PodscapeLineIcon name="grip" /> <strong>Arrange your shortcuts</strong><small>Drag icons or use the move buttons. Tap one to replace it.</small></span>
    <button type="button" className={homeStyles.jiggleDone} onClick={done}>Done</button>
    <label className={homeStyles.jigglePicker}>Replace {current.label}
     <select value={current.id} onChange={event=>change(swapManagerSlot(ids,selected,event.target.value))}>
      {pickerTools.map(tool=><option key={tool.id} value={tool.id}>{tool.label}{ids.includes(tool.id)&&tool.id!==current.id?" (swap)":""}</option>)}
     </select>
    </label>
    <div className={homeStyles.shortcutMoveControls} role="group" aria-label="Move selected Manager shortcut">
      <button type="button" disabled={selected<=0} onClick={()=>{change(moveNavigationSlot(ids,selected,selected-1));setSelected(selected-1)}} aria-label={`Move ${current.label} left`}>← Left</button>
      <button type="button" disabled={selected>=ids.length-1} onClick={()=>{change(moveNavigationSlot(ids,selected,selected+1));setSelected(selected+1)}} aria-label={`Move ${current.label} right`}>Right →</button>
    </div>
    <button type="button" className={homeStyles.jiggleReset} onClick={()=>{if(confirmWorkspaceReset("manager-shortcuts")){change([...initial.tools]);setSelected(0)}}}>Reset shortcuts</button>
   </div>:null}
   {canvasEditing?<div className={homeStyles.inlineShortcutPicker}><span>Drag shortcuts to reorder · Tap one to replace</span>
    <label>Replace {current.label}<select value={current.id} onChange={event=>change(swapManagerSlot(ids,selected,event.target.value))}>{pickerTools.map(tool=><option key={tool.id} value={tool.id}>{tool.label}</option>)}</select></label>
    <div className={homeStyles.shortcutMoveControls} role="group" aria-label="Move selected Manager shortcut">
      <button type="button" disabled={selected<=0} onClick={()=>{change(moveNavigationSlot(ids,selected,selected-1));setSelected(selected-1)}} aria-label={`Move ${current.label} left`}>← Left</button>
      <button type="button" disabled={selected>=ids.length-1} onClick={()=>{change(moveNavigationSlot(ids,selected,selected+1));setSelected(selected+1)}} aria-label={`Move ${current.label} right`}>Right →</button>
    </div>
    <button type="button" onClick={()=>{if(confirmWorkspaceReset("manager-shortcuts")){change([...initial.tools]);setSelected(0)}}}>Reset shortcuts</button>
   </div>:null}
   {!editing&&!canvasEditing?<button className={homeStyles.shortcutKeyboardEdit} type="button" onClick={()=>setEditing(true)}>Edit shortcuts</button>:null}
   <nav className={`${homeStyles.shortcuts} ${styles.managerHomeShortcuts} ${editing?homeStyles.shortcutEditing:""}`} aria-label="Manager shortcuts">
    {ids.map((id,index)=>{const tool=library.find(item=>item.id===id);if(!tool)return null;const dragHandlers=handlers(index);
      return <button type="button" key={id} data-shortcut-index={index} className={`${homeStyles.shortcut} ${index%3===0?homeStyles.sand:index%3===1?homeStyles.sage:homeStyles.rose} ${editing?homeStyles.jiggling:""} ${editing&&selected===index?homeStyles.shortcutSelected:""}`}
       aria-label={editing?`Choose or drag ${tool.label}`:tool.label} aria-description="Press and hold to rearrange or replace. Keyboard: F2." aria-pressed={editing?selected===index:undefined} data-shortcut-selected={editing&&selected===index?"true":undefined} style={editing?{animationDelay:`${index*-75}ms`}:undefined}
       {...dragHandlers} onKeyDown={event=>{if(event.key==="F2"&&!canvasEditing){event.preventDefault();setSelected(index);setEditing(true)}}} onClick={event=>{dragHandlers.onClick(event);if(!event.defaultPrevented&&!editing&&!canvasEditing){const mode=managerWorkflow(tool.id);if(mode)onWorkflow(mode);else if(canLeaveInlineWorkflow())router.push(destination(tool))}}}>
       <span className={homeStyles.shortcutIcon}><PodscapeLineIcon name={tool.icon}/></span><span title={tool.label}>{shortcutDisplayLabel(tool.label)}</span>
      </button>;
    })}
   </nav>
 </>;
}
function swapManagerSlot(ids:string[],slot:number,id:string){
 const next=[...ids],previous=next.indexOf(id);
 if(previous>=0)next[previous]=ids[slot];
 next[slot]=id;
 return next;
}

export function ManagerWorkspace({stats,enclosures,bins,events,activityAvailable,scope,primaryHref,requestedWorkflow,speciesOptions=[],workspaceView="overview",collection}:{workspaceView?:ManagerView;collection?:ReactNode;hero?:ReactNode;requestedWorkflow?:ManagerWorkflow;stats:ReactNode;enclosures:ReactNode;bins:ManagerBin[];events:ManagerEvent[];activityAvailable:boolean;scope:string;primaryHref:string;speciesOptions?:{id:string;name:string;scientific:string;existingNames:string[]}[]}){
 const router=useRouter();
 const storageKey=managerStorageKey(scope);
 const sizes=useWidgetSizes("manager",scope);
 const [layout,setLayout]=useState<Layout>(initial);
 const [ready,setReady]=useState(false);
 const [editing,setEditing]=useState(false);
 const [libraryView,setLibraryView]=useState<WidgetLibraryView>("available");
 const [widgetQuery,setWidgetQuery]=useState("");
 const [canvasEditing,setCanvasEditing]=useState(false);
 const [slot,setSlot]=useState<number|null>(null);
 const dialogRef=useWorkspaceEditorDialog(editing,()=>{setEditing(false);setSlot(null)});
 const [query,setQuery]=useState("");
 const [activeWorkflow,setActiveWorkflow]=useState<ManagerWorkflow|null>(requestedWorkflow??null);
 const [workflowAnchor,setWorkflowAnchor]=useState<Section|null>(null);
 const [workflowBin,setWorkflowBin]=useState<string|null>(null);
 useEffect(()=>{if(activeWorkflow)document.getElementById("manager-quick-workflow")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"nearest"})},[activeWorkflow,workflowBin,workflowAnchor]);
 const openWorkflow=(mode:ManagerWorkflow,id?:string,anchor:Section|null=null)=>{if(!canLeaveInlineWorkflow())return;if(mode==="colonies"){router.push(managerCollectionHref());return;}setWorkflowAnchor(anchor);setWorkflowBin(id||null);setActiveWorkflow(mode)};

 useEffect(()=>{const launch=(event:Event)=>{const id=(event as CustomEvent<{id:string}>).detail?.id;if(id&&bins.some(bin=>bin.id===id))openWorkflow("care",id)};window.addEventListener("podscape-manager-care",launch);return ()=>window.removeEventListener("podscape-manager-care",launch)},[bins]);
 // Preserve the position of the section the user held while editor controls mount above it.
 const editAnchor=useRef<{id:Section;top:number}|null>(null);
 const enterCanvas=(id?:Section)=>{if(!canLeaveInlineWorkflow())return;setActiveWorkflow(null);
  if(id){
   const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="manager"]')).find(node=>node.dataset.workspaceBlock===id);
   editAnchor.current=block?{id,top:block.getBoundingClientRect().top}:null;
  }else editAnchor.current=null;
  setCanvasEditing(true);
  setEditing(false);
  setSlot(null);
 };
 useLayoutEffect(()=>{
  if(!canvasEditing||!editAnchor.current)return;
  const {id,top}=editAnchor.current;
  editAnchor.current=null;
  const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="manager"]')).find(node=>node.dataset.workspaceBlock===id);
  if(!block)return;
  const difference=block.getBoundingClientRect().top-top;
  if(Math.abs(difference)>1)window.scrollBy({top:difference,behavior:"instant"});
 },[canvasEditing]);
 useEffect(()=>{
  const load=()=>{try{const saved=localStorage.getItem(storageKey);setLayout(saved?normalize(JSON.parse(saved)):initial)}catch{setLayout(initial)}};
  load();setReady(true);
  const onWorkspace=(event:Event)=>{
   const detail=(event as CustomEvent<{area:string;userId:string}>).detail;
   if(detail?.area==="manager"&&detail.userId===scope)load();
  };
  const onStorage=(event:StorageEvent)=>{if(event.key===storageKey)load()};
  window.addEventListener("podscape-workspace-layout-changed",onWorkspace);
  window.addEventListener("storage",onStorage);
  return ()=>{window.removeEventListener("podscape-workspace-layout-changed",onWorkspace);window.removeEventListener("storage",onStorage)};
 },[storageKey,scope]);
 const update=(next:Layout)=>{setLayout(next);try{localStorage.setItem(storageKey,JSON.stringify(next));if(scope!=="guest")window.dispatchEvent(new CustomEvent("podscape-workspace-layout-changed",{detail:{area:"manager",userId:scope}}))}catch{}if(ready&&JSON.stringify(next)!==JSON.stringify(layout)&&JSON.stringify(next)!==JSON.stringify(initial))void recordExperienceAction("manager_personalized",{order:next.order,visible:next.visible,tools:next.tools,changed:true,changedOrder:next.order.join("|")!==initial.order.join("|")});};
 const swap=(id:string)=>{if(slot===null)return;const next=[...layout.tools];const prior=next.indexOf(id);if(prior>=0){[next[slot],next[prior]]=[next[prior],next[slot]]}else next[slot]=id;update({...layout,tools:next});setSlot(null)};
 const move=(id:Section,dir:number)=>update({...layout,order:moveBlock(layout.order,visible,id,dir)});
 const reorder=(from:Section,to:Section)=>update({...layout,order:dropBlock(layout.order,from,to)});
 const visible=layout.order.filter(id=>layout.visible.includes(id)&&id!=="hero"&&id!=="tools");
 const matching=query.trim().toLocaleLowerCase();
 const matchingBins=matching?bins.filter(bin=>[bin.name,bin.label,bin.species,bin.displayName,bin.scientificName,bin.status].some(value=>value?.toLocaleLowerCase().includes(matching))).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)):[];
 const searchResults=matchingBins.slice(0,8);
 const {dragging,begin,move:dragMove,stop}=useWorkspaceDrag<Section>("manager",visible,reorder);
 const finishCanvas=()=>{stop();editAnchor.current=null;setCanvasEditing(false)};
 const resetToDefault=()=>{if(!confirmWorkspaceReset("manager"))return;stop();sizes.reset();update({...initial,order:[...defaults],visible:[...initial.visible],tools:[...layout.tools]});setSlot(null)};
 const applyPreset=(preset:"compact"|"detailed")=>{const base=preset==="compact"?initial:detailed;update({...layout,order:[...base.order],visible:[...base.visible]});setSlot(null)};
 const renderSections=(override?:{id:Section;size:WidgetSize}):Record<Section,ReactNode>=>({
  watch:<ColonyWatchWidget bins={bins} scope={scope} size={override?.id==="watch"?override.size:sizes.sizeFor("watch")}/>,
  quickBin:<QuickBinWidget bins={bins} onOpen={(mode,id)=>openWorkflow(mode,id,"quickBin")} size={(override?.id==="quickBin"?override.size:sizes.sizeFor("quickBin"))}/>,
  substrate:<SubstrateCalculatorWidget size={override?.id==="substrate"?override.size:sizes.sizeFor("substrate")}/>,
  hero:<PortalShell title="Manager" icon="manager" description="Your everyday colony care." actions={layout.tools.includes("care")?null:<button type="button" data-ps-action="text" onClick={()=>openWorkflow("care")}>Quick Care</button>} search={<section className={styles.managerPrimarySearch} role="search" aria-label="Search your colonies"><div className={styles.managerFinder}>
    <div data-portal-search-field className={styles.managerSearchField}><span aria-hidden="true"><PodscapeLineIcon name="search"/></span><input id="manager-collection-search" aria-label="Search your collection" type="search" enterKeyHint="search" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Escape"){setQuery("");event.currentTarget.blur()}else if(event.key==="Enter"){event.preventDefault();if(matching)document.getElementById("manager-search-results")?.focus();else openWorkflow("colonies")}}} placeholder="Search colonies…" autoComplete="off"/>{query?<button type="button" onClick={()=>setQuery("")} aria-label="Clear collection search">×</button>:null}<button type="button" aria-label="Show matching colonies" onClick={()=>{if(matching)document.getElementById("manager-search-results")?.focus();else openWorkflow("colonies");}}><PodscapeLineIcon name="arrow-right"/></button></div>
    {matching?<div id="manager-search-results" tabIndex={-1} className={styles.managerSearchResults} role="region" aria-live="polite" aria-label="Matching colonies">{searchResults.length?<p className={styles.managerSearchCount}>{matchingBins.length} matching {matchingBins.length===1?"colony":"colonies"}{matchingBins.length>8?" · Showing 8 most recently updated":""}</p>:null}{searchResults.length?searchResults.map(bin=><div className={styles.managerResultRow} key={bin.id}><Link href={`/keeper/${bin.id}`} aria-label={`Open ${bin.displayName}`}><strong>{bin.displayName}</strong><span>{bin.scientificName}</span><span>{[bin.binDetail,bin.label,`${bin.quantity} recorded`].filter(Boolean).join(" · ")}</span><b aria-hidden="true">→</b></Link><button type="button" onClick={()=>{setQuery("");openWorkflow("care",bin.id)}} aria-label={`Log care for ${bin.displayName}`}><PodscapeLineIcon name="droplet"/> Care</button></div>):<p>No colonies match “{query}”. <Link href={managerCollectionHref()}>Browse all colonies →</Link></p>}</div>:null}
  </div></section>} shortcuts={<ManagerQuickShortcuts ids={layout.tools} change={ids=>update({...layout,tools:ids})} primaryHref={primaryHref} canvasEditing={canvasEditing} onWorkflow={mode=>openWorkflow(mode)}/>}/>,
  tools:<>{activeWorkflow&&!canvasEditing?<div id="manager-quick-workflow" className={styles.managerInlineWorkflow}><ManagerWorkflowPanel key={activeWorkflow+":"+(workflowBin||"")} mode={activeWorkflow} bins={bins} speciesOptions={speciesOptions} events={events} activityAvailable={activityAvailable} onSwitchWorkflow={(mode,id)=>openWorkflow(mode,id,workflowAnchor)} initialBinId={workflowBin} onClose={()=>setActiveWorkflow(null)}/></div>:null}
  </>,
  stats:(override?.id==="stats"?override.size:sizes.sizeFor("stats"))==="large"?stats:<WidgetMetric title="Colony Totals" icon="jar" metrics={[{label:"Recorded pods",value:bins.reduce((sum,bin)=>sum+bin.quantity,0)},...((override?.id==="stats"?override.size:sizes.sizeFor("stats"))==="medium"?[{label:"Bins",value:bins.length},{label:"Species / morphs",value:new Set(bins.map(bin=>bin.species)).size}]:[])]} onAction={()=>openWorkflow("colonies")} action="Colonies"/>,
  care:<ManagerCareOverview size={(override?.id==="care"?override.size:sizes.sizeFor("care"))} bins={bins} onCare={id=>openWorkflow("care",id,"care")} onSchedule={()=>openWorkflow("schedule",undefined,"care")}/>,
  activity:<ManagerActivityFeed size={(override?.id==="activity"?override.size:sizes.sizeFor("activity"))} events={events} available={activityAvailable}/>,
  insights:<ManagerInsights size={(override?.id==="insights"?override.size:sizes.sizeFor("insights"))} bins={bins} events={events} available={activityAvailable}/>,
  enclosures:(override?.id==="enclosures"?override.size:sizes.sizeFor("enclosures"))==="large"?enclosures:<WidgetMetric title="Recent Bins" icon="jar" metrics={bins.length?[...bins].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)).slice(0,(override?.id==="enclosures"?override.size:sizes.sizeFor("enclosures"))==="small"?1:2).map(bin=>({label:bin.displayName,value:bin.quantity})): [{label:"No bins yet",value:"—"}]} onAction={()=>openWorkflow("colonies")} action="Colonies"/>
 });
 const sections=renderSections();
 const matchesWidget=(id:Section)=>widgetMatchesView(layout.visible.includes(id),libraryView)&&widgetMatchesSearch(widgetQuery,labels[id],widgetGroup("manager",id),widgetPurpose("manager",id));
 const widgetMatchCount=(defaults.filter(id=>!required.includes(id)&&widgetAllowed("manager",id)&&(!["watch","stats","enclosures","insights"].includes(id)||layout.visible.includes(id)))).filter(id=>matchesWidget(id)).length;

 return <HomeCanvasEditContext.Provider value={canvasEditing}><div className={`${styles.managerWorkspace} ${canvasEditing?homeStyles.homeCanvasEditing:""}`} data-workspace-root="manager" onPointerMove={event=>{if(canvasEditing)dragMove(event)}} onPointerUp={()=>{if(canvasEditing)stop()}} onPointerCancel={()=>{if(canvasEditing)stop()}}>
{workspaceView==="overview"&&!canvasEditing&&<button type="button" className={homeStyles.desktopDashboardEdit} onClick={()=>enterCanvas()} aria-label="Edit Manager dashboard"><PodscapeLineIcon name="edit"/> Edit Manager</button>}
  {canvasEditing?<WorkspaceEditToolbar title="Arrange Manager" description="Arrange widgets below your portal header." onAdd={()=>{finishCanvas();setWidgetQuery("");setLibraryView("all");setEditing(true);setSlot(null)}} onReset={resetToDefault} onDone={finishCanvas}/>:null}
  {editing?<dialog data-widget-library-modal aria-labelledby="manager-widget-title" className={homeStyles.homeEditorOverlay} onPointerDown={e=>{if(e.target===e.currentTarget){setEditing(false);setSlot(null)}}}>
   <div className={`${homeStyles.widgetEditor} ${homeStyles.widgetLibrary}`} ref={dialogRef}>
    <WidgetLibraryHeading eyebrow="YOUR WORKSPACE, YOUR WAY" titleId="manager-widget-title" onDone={()=>{setEditing(false);setSlot(null)}} arrangeLabel="Arrange Manager" onArrange={()=>{setEditing(false);setSlot(null);setCanvasEditing(true)}}/>
    <details data-library-presets className={homeStyles.libraryPresets}><summary>Starting layouts</summary><div className={styles.managerPresets} role="group" aria-label="Dashboard starting layouts"><button type="button" onClick={()=>{applyPreset("compact");setLibraryView("all")}}>Everyday Manager <small>Your chosen shortcuts, bins and care in one workspace</small></button><button type="button" onClick={()=>{applyPreset("detailed");setLibraryView("all")}}>Detailed dashboard <small>All collection widgets</small></button></div></details>
    
    <WidgetLibraryFilter view={libraryView} onChange={setLibraryView} added={visible.length} total={defaults.filter(id=>!required.includes(id)&&widgetAllowed("manager",id)&&(!["watch","stats","enclosures","insights"].includes(id)||layout.visible.includes(id))).length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
    {slot!==null?<div className={styles.managerEditor}><div className={styles.managerPickerTitle}><h3>Replace Shortcut {slot+1}</h3><button type="button" onClick={()=>setSlot(null)} aria-label="Close tool picker">×</button></div><div className={styles.managerToolLibrary}>{library.filter(tool=>!["activity","photos"].includes(tool.id)||layout.tools.includes(tool.id)).map(tool=><button type="button" key={tool.id} onClick={()=>swap(tool.id)}><PodscapeLineIcon name={tool.icon}/><span>{tool.label}</span>{layout.tools[slot]===tool.id?" ✓":""}</button>)}</div></div>:<>
    {widgetMatchCount===0?<WidgetLibraryEmptyState view={libraryView} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
          <div className={homeStyles.widgetLibraryGroups}><VisualWidgetGallery entries={defaults.filter(id=>!required.includes(id)&&widgetAllowed("manager",id)&&(!["watch","stats","enclosures","insights"].includes(id)||layout.visible.includes(id))&&matchesWidget(id)).map(id=>({id,title:labels[id],description:widgetPurpose("manager",id),icon:id==="care"?"droplet":id==="activity"?"note":id==="insights"?"community":"jar",group:widgetGroup("manager",id)||"Other",added:layout.visible.includes(id),size:sizes.sizeFor(id),options:sizes.supported(id),render:size=>renderSections({id,size})[id],onSize:size=>sizes.resize(id,size),onToggle:()=>update({...layout,visible:layout.visible.includes(id)?layout.visible.filter(v=>v!==id):[...layout.visible,id]})}))}/></div></>}
    
   </div>
  </dialog>:null}
  {workspaceView!=="overview"&&<button type="button" data-ps-action="text" onClick={()=>{if(canLeaveInlineWorkflow())router.push("/keeper")}}>← Manager</button>}
  {workspaceView==="species"||workspaceView==="colonies"?collection:workspaceView==="overview"?<>{sections.hero}{!workflowAnchor||!visible.includes(workflowAnchor)?sections.tools:null}
  <WidgetGrid>{visible.map((id,index)=><Fragment key={id}><WorkspaceEditBlock key={id} id={id} scope="manager" size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} label={labels[id]} index={index} count={visible.length} editing={canvasEditing} dragging={dragging===id} required={required.includes(id)} onMove={move} onRemove={id=>update({...layout,visible:layout.visible.filter(v=>v!==id)})} begin={begin} move={dragMove} stop={stop} interactiveChildren={id==="tools"} onLongPress={()=>enterCanvas(id)}>{sections[id]}</WorkspaceEditBlock>{workflowAnchor===id&&activeWorkflow&&!canvasEditing?<div style={{gridColumn:"1 / -1",minWidth:0}}>{sections.tools}</div>:null}</Fragment>)}</WidgetGrid>
  {sizes.notice?<p role="status">{sizes.notice}</p>:null}
  {ready&&!canvasEditing?<div className={homeStyles.addWidgetFooter}><button type="button" className={homeStyles.addWidgetButton} onClick={()=>{setWidgetQuery("");setLibraryView("all");setEditing(true);setSlot(null)}}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
 </>:<><PortalShell title={workspaceView==="care"?"Care":"History"} icon={workspaceView==="care"?"droplet":"note"} description={workspaceView==="care"?"Record care, observations and population.":"Review your recorded colony activity."} search={null} shortcuts={null}/>
  {workspaceView==="care"?<nav className={styles.managerCareNav} aria-label="Care actions">{([{id:"care",label:"Quick care"},{id:"bulk",label:"Multi-care"},{id:"schedule",label:"Schedule"},{id:"population",label:"Population"},{id:"notes",label:"Observation"}] as const).map(item=><button key={item.id} type="button" aria-pressed={activeWorkflow===item.id} onClick={()=>openWorkflow(item.id)}>{item.label}</button>)}</nav>:null}
  {activeWorkflow?sections.tools:<button data-ps-action="primary" type="button" onClick={()=>openWorkflow(workspaceView==="care"?"care":"history")}>{workspaceView==="care"?"Log care":"Open history"}</button>}</>}
 </div></HomeCanvasEditContext.Provider>;
}
