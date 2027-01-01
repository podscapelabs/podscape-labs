"use client";
import {Fragment,useLayoutEffect,useState,type ReactNode} from "react";
import {PortalState} from "./PortalState";
import {WidgetGrid,useWidgetSizes,type WidgetSize} from "./WidgetGrid";
import {VisualWidgetGallery} from "./VisualWidgetGallery";
import {WorkspaceEditBlock,WorkspaceEditToolbar,useWorkspaceDrag} from "./WorkspaceEditCanvas";
import {WidgetLibraryHeading} from "./WidgetLibraryChrome";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "./WidgetLibraryFilter";
import {widgetMatchesSearch} from "./widget-library-search";
import {useWorkspaceEditorDialog} from "./useWorkspaceEditorDialog";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import {dropBlock,moveBlock,uniqueAllowed,visibleBlocks} from "./workspace-layout";
import {widgetGroup,widgetPurpose,widgetLibraryGroup,widgetDiscoverable,portalWidgetGroups} from "./workspace-widget-policy";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import home from "./PodscapeHome.module.css";
type Portal="market"|"account"|"achievements"|"analytics"|"owner-studio"|"community"|"field-guide"|"podbound"|"colony"|"colonies";
export type PortalGridWidget={id:string;title:string;icon:PodscapeIconName;description?:string;group?:string;render:(size:WidgetSize)=>ReactNode};
type Layout={order:string[];visible:string[]};
export function PortalWidgetWorkspace({portal,title,scope,widgets,defaults,introducedDefaults=[],legacyStorageKey,retiredWidgetAliases,inlineAfter,inlineContent}:{portal:Portal;title:string;scope:string;widgets:PortalGridWidget[];defaults:string[];introducedDefaults?:string[];legacyStorageKey?:string;retiredWidgetAliases?:Record<string,string>;inlineAfter?:string|null;inlineContent?:ReactNode}){
 const ids=widgets.map(w=>w.id);
 const curated:Partial<Record<typeof portal,readonly string[]>>={market:["speciesValue","marketRange","marketCoverage"],account:["profile","level","showcase","appearance"],achievements:["nearby","mastery","showcase","molt"],analytics:["accounts","keeper","growth","operations"],"owner-studio":["myDesks","registrations","community"],community:["roadmap"],"field-guide":["featured","latest","discover"],podbound:["simulator","artwork","latest","species"],colony:["care","population","environment","observations"],colonies:["myBins","care","overview","marketLeaders"]};
 const initial=():Layout=>{const preferred=curated[portal]?.filter(id=>ids.includes(id))||[];const visible=preferred.length?preferred:defaults.filter(id=>ids.includes(id));return {order:[...new Set([...visible,...ids])],visible}};
 const key="podscape-portal-widgets-v1:"+portal+":"+scope;
 const [layout,setLayout]=useState<Layout>(initial);
 const [loadedKey,setLoadedKey]=useState(""),[editing,setEditing]=useState(false),[libraryOpen,setLibraryOpen]=useState(false);
 const [view,setView]=useState<WidgetLibraryView>("all");
 const [widgetQuery,setWidgetQuery]=useState("");
 const [notice,setNotice]=useState("");
 const sizes=useWidgetSizes(portal,scope);
 const dialog=useWorkspaceEditorDialog(libraryOpen,()=>setLibraryOpen(false));
 const signature=ids.join("|");
 // A conditional widget must retain its saved placement when browsing a bin where it is unavailable.
 const persistentIds=portal==="colony"?[...new Set([...ids,"speciesTotalValue","colonyMarketValue"])]:ids;
 const ready=loadedKey===key+":"+signature&&sizes.ready;
 useLayoutEffect(()=>{
  const load=()=>{try{const savedLayout=localStorage.getItem(key);const legacy=legacyStorageKey?localStorage.getItem(legacyStorageKey):null;const raw=JSON.parse(savedLayout||legacy||"null");if(raw&&Array.isArray(raw.order)&&Array.isArray(raw.visible)){const migrate=(values:unknown[])=>values.map(id=>typeof id==="string"?(retiredWidgetAliases?.[id]||id):id);const old=portal==="colonies"&&savedLayout&&raw.keeperMerged!==true&&legacy?JSON.parse(legacy):null;const saved=uniqueAllowed(migrate([...raw.order,...(Array.isArray(old?.order)?old.order:[])]),persistentIds);const visible=uniqueAllowed(migrate([...raw.visible,...(Array.isArray(old?.visible)?old.visible:[])]),persistentIds);const migrated={order:[...saved,...ids.filter(id=>!saved.includes(id))],visible:raw.version===2?visible:uniqueAllowed([...visible,...introducedDefaults],persistentIds)};setLayout(migrated);if(old||(!savedLayout&&legacy)||(raw.version!==2&&introducedDefaults.length)){try{localStorage.setItem(key,JSON.stringify({...migrated,version:2,...(portal==="colonies"?{keeperMerged:true}:{})}))}catch{}}return}}catch{}const defaultsLayout=initial();setLayout(defaultsLayout);if(legacyStorageKey){try{localStorage.setItem(key,JSON.stringify({...defaultsLayout,version:2}))}catch{}}};
  load();setLoadedKey(key+":"+signature);setNotice("");const sync=(event:StorageEvent)=>{if(event.key===key)load()};window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync);
 },[key,signature]);
 const save=(next:Layout)=>{setLayout(next);try{localStorage.setItem(key,JSON.stringify({...next,version:2,...(portal==="colonies"?{keeperMerged:true}:{})}));setNotice("")}catch{setNotice("Layout could not be saved on this device.")}};
 const active=ready?visibleBlocks(layout.order,layout.visible).filter(id=>ids.includes(id)):[];
 const {dragging,begin,move:dragMove,stop}=useWorkspaceDrag<string>(portal,active,(from,to)=>save({...layout,order:dropBlock(layout.order,from,to)}));
 const finish=()=>{stop();setEditing(false)};
 const reset=()=>{if(confirmWorkspaceReset(portal)){stop();sizes.reset();save(initial())}};
 const toggle=(id:string)=>save({...layout,visible:layout.visible.includes(id)?layout.visible.filter(item=>item!==id):[...layout.visible,id]});
 const matchesWidget=(id:string)=>widgetDiscoverable(portal,id,layout.visible.includes(id))&&widgetMatchesView(layout.visible.includes(id),view)&&widgetMatchesSearch(widgetQuery,widgets.find(w=>w.id===id)?.title,widgets.find(w=>w.id===id)?.description,widgets.find(w=>w.id===id)?.group,widgetGroup(portal,id),widgetPurpose(portal,id));
 const widgetMatchCount=(widgets.map(w=>w.id)).filter(id=>matchesWidget(id)).length;

 return <section aria-label={title+" widgets"} className={home.portalWidgetWorkspace} data-workspace-root={portal} onPointerMove={e=>{if(editing)dragMove(e)}} onPointerUp={()=>{if(editing)stop()}} onPointerCancel={()=>{if(editing)stop()}}>
  {editing?<WorkspaceEditToolbar title={"Arrange "+title} description={portal==="colony"?"Changes apply to all colonies on this device.":"Drag widgets, move them with arrows or choose their size."} onAdd={()=>{finish();setWidgetQuery("");setView("all");setLibraryOpen(true)}} onReset={reset} onDone={finish}/>:null}
  {!ready?<PortalState kind="loading" title="Loading widgets…"/>:null}
  <WidgetGrid>{!editing&&inlineContent&&(!inlineAfter||!active.includes(inlineAfter))?<div style={{gridColumn:"1 / -1",minWidth:0}}>{inlineContent}</div>:null}{active.map((id,index)=>{const widget=widgets.find(w=>w.id===id)!;return <Fragment key={id}><WorkspaceEditBlock key={id} id={id} scope={portal} label={widget.title} size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} index={index} count={active.length} editing={editing} dragging={dragging===id} required={false} onMove={(item,delta)=>save({...layout,order:moveBlock(layout.order,active,item,delta)})} onRemove={toggle} begin={begin} move={dragMove} stop={stop} onLongPress={()=>setEditing(true)}>{widget.render(sizes.sizeFor(id))}</WorkspaceEditBlock>{!editing&&inlineAfter===id&&inlineContent?<div style={{gridColumn:"1 / -1",minWidth:0}}>{inlineContent}</div>:null}</Fragment>})}</WidgetGrid>
  {notice||sizes.notice?<PortalState kind="error" title="Layout not saved" description={notice||sizes.notice}/>:null}
  {ready&&!editing&&!active.length&&!inlineContent?<p role="status">No widgets added yet. Use Add Widget to customize this space.</p>:null}
  {ready&&!editing?<div className={home.addWidgetFooter}><button className={home.addWidgetButton} type="button" onClick={()=>{setWidgetQuery("");setView("all");setLibraryOpen(true)}}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  {libraryOpen?<dialog data-widget-library-modal aria-labelledby={portal+"-widgets-title"} className={home.homeEditorOverlay} onPointerDown={e=>{if(e.target===e.currentTarget)setLibraryOpen(false)}}><div ref={dialog} className={home.widgetLibrary}>
   <WidgetLibraryHeading eyebrow={title} titleId={portal+"-widgets-title"} onDone={()=>setLibraryOpen(false)} arrangeLabel={"Arrange "+title} onArrange={()=>{setLibraryOpen(false);setEditing(true)}}/>
   
   <WidgetLibraryFilter view={view} onChange={setView} added={active.length} total={widgets.filter(w=>widgetDiscoverable(portal,w.id,layout.visible.includes(w.id))).length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
   {widgetMatchCount===0?<WidgetLibraryEmptyState view={view} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
   <div className={home.widgetLibraryGroups}><VisualWidgetGallery entries={widgets.filter(w=>matchesWidget(w.id)).map(w=>({id:w.id,title:w.title,description:w.description||widgetPurpose(portal,w.id),icon:w.icon,group:widgetLibraryGroup(portal,w.id,layout.visible.includes(w.id)),added:layout.visible.includes(w.id),size:sizes.sizeFor(w.id),options:sizes.supported(w.id),render:w.render,onSize:size=>sizes.resize(w.id,size),onToggle:()=>toggle(w.id)}))}/></div>
   
  </div></dialog>:null}
 </section>
}
