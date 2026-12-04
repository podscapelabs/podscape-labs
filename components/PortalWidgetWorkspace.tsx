"use client";
import {useEffect,useState,type ReactNode} from "react";
import {WidgetGrid,WidgetSizePicker,useWidgetSizes,type WidgetSize} from "./WidgetGrid";
import {WorkspaceEditBlock,WorkspaceEditToolbar,useWorkspaceDrag} from "./WorkspaceEditCanvas";
import {WidgetLibraryHeading,WidgetLibrarySummary} from "./WidgetLibraryChrome";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "./WidgetLibraryFilter";
import {widgetMatchesSearch} from "./widget-library-search";
import {useWorkspaceEditorDialog} from "./useWorkspaceEditorDialog";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import {dropBlock,moveBlock,uniqueAllowed,visibleBlocks} from "./workspace-layout";
import {widgetGroup,widgetPurpose,portalWidgetGroups} from "./workspace-widget-policy";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import home from "./PodscapeHome.module.css";
type Portal="index"|"owner-studio";
export type PortalGridWidget={id:string;title:string;icon:PodscapeIconName;render:(size:WidgetSize)=>ReactNode};
type Layout={order:string[];visible:string[]};
export function PortalWidgetWorkspace({portal,title,scope,widgets,defaults}:{portal:Portal;title:string;scope:string;widgets:PortalGridWidget[];defaults:string[]}){
 const ids=widgets.map(w=>w.id);
 const initial=():Layout=>({order:ids,visible:defaults.filter(id=>ids.includes(id))});
 const key="podscape-portal-widgets-v1:"+portal+":"+scope;
 const [layout,setLayout]=useState<Layout>(initial);
 const [ready,setReady]=useState(false),[editing,setEditing]=useState(false),[libraryOpen,setLibraryOpen]=useState(false);
 const [view,setView]=useState<WidgetLibraryView>("all");
 const [widgetQuery,setWidgetQuery]=useState("");
 const [notice,setNotice]=useState("");
 const sizes=useWidgetSizes(portal,scope);
 const dialog=useWorkspaceEditorDialog(libraryOpen,()=>setLibraryOpen(false));
 const signature=ids.join("|");
 useEffect(()=>{
  const load=()=>{try{const raw=JSON.parse(localStorage.getItem(key)||"null");if(raw&&Array.isArray(raw.order)&&Array.isArray(raw.visible)){const saved=uniqueAllowed(raw.order,ids);setLayout({order:[...saved,...ids.filter(id=>!saved.includes(id))],visible:uniqueAllowed(raw.visible,ids)});return}}catch{}setLayout(initial())};
  load();setReady(true);setNotice("");const sync=(event:StorageEvent)=>{if(event.key===key)load()};window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync);
 },[key,signature]);
 const save=(next:Layout)=>{setLayout(next);try{localStorage.setItem(key,JSON.stringify(next));setNotice("")}catch{setNotice("Layout could not be saved on this device.")}};
 const active=visibleBlocks(layout.order,layout.visible).filter(id=>ids.includes(id));
 const {dragging,begin,move:dragMove,stop}=useWorkspaceDrag<string>(portal,active,(from,to)=>save({...layout,order:dropBlock(layout.order,from,to)}));
 const finish=()=>{stop();setEditing(false)};
 const reset=()=>{if(confirmWorkspaceReset(portal)){stop();sizes.reset();save(initial())}};
 const toggle=(id:string)=>save({...layout,visible:layout.visible.includes(id)?layout.visible.filter(item=>item!==id):[...layout.visible,id]});
 const matchesWidget=(id:string)=>widgetMatchesView(layout.visible.includes(id),view)&&widgetMatchesSearch(widgetQuery,widgets.find(w=>w.id===id)?.title,widgetGroup(portal,id),widgetPurpose(portal,id));
 const widgetMatchCount=(widgets.map(w=>w.id)).filter(id=>matchesWidget(id)).length;

 return <section aria-label={title+" widgets"} className={home.portalWidgetWorkspace} data-workspace-root={portal} onPointerMove={e=>{if(editing)dragMove(e)}} onPointerUp={()=>{if(editing)stop()}} onPointerCancel={()=>{if(editing)stop()}}>
  {editing?<WorkspaceEditToolbar title={"Arrange "+title} description="Drag widgets, move them with arrows or choose their size." onAdd={()=>{finish();setWidgetQuery("");setView("all");setLibraryOpen(true)}} onReset={reset} onDone={finish}/>:null}
  <WidgetGrid>{active.map((id,index)=>{const widget=widgets.find(w=>w.id===id)!;return <WorkspaceEditBlock key={id} id={id} scope={portal} label={widget.title} size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} index={index} count={active.length} editing={editing} dragging={dragging===id} required={false} onMove={(item,delta)=>save({...layout,order:moveBlock(layout.order,active,item,delta)})} onRemove={toggle} begin={begin} move={dragMove} stop={stop} onLongPress={()=>setEditing(true)}>{widget.render(sizes.sizeFor(id))}</WorkspaceEditBlock>})}</WidgetGrid>
  {notice||sizes.notice?<p role="status">{notice||sizes.notice}</p>:null}
  {ready&&!editing?<div className={home.addWidgetFooter}><button className={home.addWidgetButton} type="button" onClick={()=>{setWidgetQuery("");setView("all");setLibraryOpen(true)}}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  {libraryOpen?<div className={home.homeEditorOverlay} onPointerDown={e=>{if(e.target===e.currentTarget)setLibraryOpen(false)}}><div ref={dialog} className={home.widgetLibrary} role="dialog" aria-modal="true" aria-labelledby={portal+"-widgets-title"}>
   <WidgetLibraryHeading eyebrow={"YOUR "+title.toUpperCase()+", YOUR WAY"} titleId={portal+"-widgets-title"} onDone={()=>setLibraryOpen(false)}/>
   <p>Choose the information you want without changing the full directory or your records.</p>
   <WidgetLibrarySummary added={active.length} total={widgets.length} arrangeLabel={"Arrange "+title} onArrange={()=>{setLibraryOpen(false);setEditing(true)}}/>
   <WidgetLibraryFilter view={view} onChange={setView} added={active.length} total={widgets.length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
   {widgetMatchCount===0?<WidgetLibraryEmptyState view={view} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
   <div className={home.widgetLibraryGroups}>{portalWidgetGroups[portal].map(group=>{const list=widgets.filter(w=>widgetGroup(portal,w.id)===group&&matchesWidget(w.id));return list.length?<section key={group}><h3>{group}</h3><div className={home.widgetGallery}>{list.map(w=><article className={home.widgetGalleryCard} key={w.id}><div className={home.widgetPreview}><span><PodscapeLineIcon name={w.icon}/></span><div><strong>{w.title}</strong><small>{widgetPurpose(portal,w.id)}</small></div></div><div className={home.widgetGalleryCopy}><WidgetSizePicker label={w.title} value={sizes.sizeFor(w.id)} options={sizes.supported(w.id)} onChange={size=>sizes.resize(w.id,size)}/><button type="button" aria-pressed={layout.visible.includes(w.id)} className={layout.visible.includes(w.id)?home.widgetRemove:home.widgetAdd} onClick={()=>toggle(w.id)}>{layout.visible.includes(w.id)?"Remove":"+ Add"}</button></div></article>)}</div></section>:null})}</div>
   <div className={home.widgetLibraryFooter}><small>Saved on this device</small><button type="button" onClick={reset}>Reset layout</button></div>
  </div></div>:null}
 </section>
}
