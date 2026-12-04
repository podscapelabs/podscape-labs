"use client";
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import {WorkspaceEditBlock,WorkspaceEditToolbar,useWorkspaceDrag} from "@/components/WorkspaceEditCanvas";
import {WidgetGrid,WidgetSizePicker,useWidgetSizes,type WidgetSize} from "@/components/WidgetGrid";
import {WidgetLibraryHeading,WidgetLibrarySummary} from "@/components/WidgetLibraryChrome";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "@/components/WidgetLibraryFilter";
import {widgetMatchesSearch} from "@/components/widget-library-search";
import {useWorkspaceEditorDialog} from "@/components/useWorkspaceEditorDialog";
import {confirmWorkspaceReset} from "@/components/workspace-edit-standards";
import {dropBlock,moveBlock,uniqueAllowed,visibleBlocks} from "@/components/workspace-layout";
import {portalWidgetGroups,widgetGroup,widgetPurpose,widgetAllowed} from "@/components/workspace-widget-policy";
import {shopWidgetNames} from "@/components/workspace-widget-labels";
import home from "@/components/PodscapeHome.module.css";
import styles from "./shop-home.module.css";

export type ShopWidgetId=keyof typeof shopWidgetNames;
type Layout={order:ShopWidgetId[];visible:ShopWidgetId[]};
const order:ShopWidgetId[]=["featured","categories","recent","vendors","availability","budget"];
const defaults:ShopWidgetId[]=["featured","categories","recent","vendors"];
const icons:Record<ShopWidgetId,PodscapeIconName>={featured:"creative",categories:"grid",recent:"news",vendors:"vendor",availability:"shop",budget:"shop"};
const initial=():Layout=>({order:[...order],visible:[...defaults]});
function readLayout(key:string):Layout{
 try{
  const value=JSON.parse(localStorage.getItem(key)||"null") as Partial<Layout>|null;
  if(!value||!Array.isArray(value.order)||!Array.isArray(value.visible))return initial();
  const saved=uniqueAllowed(value.order,order);
  return {order:[...saved,...order.filter(id=>!saved.includes(id))],visible:uniqueAllowed(value.visible,order)};
 }catch{return initial()}
}
export function ShopWorkspace({scope,widgets}:{scope:string;widgets:Record<ShopWidgetId,Record<WidgetSize,ReactNode>>}){
 const router=useRouter();
 const storageKey="podscape-shop-widgets-v1:"+scope;
 const sizes=useWidgetSizes("shop",scope);
 const [layout,setLayout]=useState<Layout>(initial);
 const [ready,setReady]=useState(false);
 const [editing,setEditing]=useState(false);
 const [libraryOpen,setLibraryOpen]=useState(false);
 const [libraryView,setLibraryView]=useState<WidgetLibraryView>("available");
 const [widgetQuery,setWidgetQuery]=useState("");
 const [notice,setNotice]=useState("");
 const dialogRef=useWorkspaceEditorDialog(libraryOpen,()=>setLibraryOpen(false));
 const anchor=useRef<{id:ShopWidgetId;top:number}|null>(null);
 useEffect(()=>{
  const load=()=>setLayout(readLayout(storageKey));load();setReady(true);setNotice("");
  const sync=(event:StorageEvent)=>{if(event.key===storageKey)load()};
  window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync);
 },[storageKey]);
 // Legacy links from older shortcuts still open the complete browsing view.
 useEffect(()=>{
  const handle=()=>{const hash=window.location.hash;const map:Record<string,string>={"#products":"/shop?view=products","#featured":"/shop?view=featured","#categories":"/shop?view=categories","#community":"/shop/vendors"};if(map[hash])router.replace(map[hash]);};
  handle();window.addEventListener("hashchange",handle);return ()=>window.removeEventListener("hashchange",handle);
 },[router]);
 function save(next:Layout){
  setLayout(next);
  try{localStorage.setItem(storageKey,JSON.stringify(next));setNotice("")}
  catch{setNotice("Your layout changed for this session, but this device could not save it.")}
 }
 const active=visibleBlocks(layout.order,layout.visible);
 const reorder=(from:ShopWidgetId,to:ShopWidgetId)=>save({...layout,order:dropBlock(layout.order,from,to)});
 const {dragging,begin,move:dragMove,stop}=useWorkspaceDrag<ShopWidgetId>("shop",active,reorder);
 const remove=(id:ShopWidgetId)=>save({...layout,visible:layout.visible.filter(item=>item!==id)});
 const add=(id:ShopWidgetId)=>{if(widgetAllowed("shop",id)&&!layout.visible.includes(id))save({...layout,visible:[...layout.visible,id]})};
 const move=(id:ShopWidgetId,dir:number)=>save({...layout,order:moveBlock(layout.order,layout.visible,id,dir)});
 const reset=()=>{if(confirmWorkspaceReset("shop")){stop();sizes.reset();save(initial())}};
 const enterCanvas=(id?:ShopWidgetId)=>{
  const node=id?Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="shop"]')).find(el=>el.dataset.workspaceBlock===id):undefined;
  anchor.current=id&&node?{id,top:node.getBoundingClientRect().top}:null;
  setLibraryOpen(false);setEditing(true);
 };
 useLayoutEffect(()=>{
  if(!editing||!anchor.current)return;
  const {id,top}=anchor.current;anchor.current=null;
  const node=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="shop"]')).find(el=>el.dataset.workspaceBlock===id);
  if(node){const delta=node.getBoundingClientRect().top-top;if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:"instant"})}
 },[editing]);
 const finishCanvas=()=>{stop();anchor.current=null;setEditing(false)};
 const openLibrary=()=>{setWidgetQuery("");setLibraryView("all");setLibraryOpen(true)};
 const matchesWidget=(id:ShopWidgetId)=>widgetMatchesView(layout.visible.includes(id),libraryView)&&widgetMatchesSearch(widgetQuery,shopWidgetNames[id],widgetGroup("shop",id),widgetPurpose("shop",id));
 const widgetMatchCount=(order).filter(id=>matchesWidget(id)).length;

 return <div className={styles.shopWorkspace} data-workspace-root="shop" onPointerMove={event=>{if(editing)dragMove(event)}} onPointerUp={()=>{if(editing)stop()}} onPointerCancel={()=>{if(editing)stop()}}>
  {editing?<WorkspaceEditToolbar title="Arrange Shop" description="Move widgets using the handles or arrows." onAdd={()=>{finishCanvas();openLibrary()}} onReset={reset} onDone={finishCanvas}/>:null}
  <WidgetGrid>{active.map((id,index)=><WorkspaceEditBlock key={id} id={id} scope="shop" size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} label={shopWidgetNames[id]} index={index} count={active.length} editing={editing} dragging={dragging===id} required={false} onMove={move} onRemove={remove} begin={begin} move={dragMove} stop={stop} onLongPress={()=>enterCanvas(id)}>{widgets[id][sizes.sizeFor(id)]}</WorkspaceEditBlock>)}</WidgetGrid>
  {sizes.notice?<p role="status" className={styles.previewNotice}>{sizes.notice}</p>:null}
  {notice?<p role="status" className={styles.previewNotice}>{notice}</p>:null}
  {ready&&!editing?<div className={home.addWidgetFooter}><button type="button" className={home.addWidgetButton} onClick={openLibrary}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  {libraryOpen?<div className={home.homeEditorOverlay} onPointerDown={event=>{if(event.target===event.currentTarget)setLibraryOpen(false)}}><div className={`${home.widgetEditor} ${home.widgetLibrary}`} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="shop-widget-title">
   <WidgetLibraryHeading eyebrow="YOUR SHOP, YOUR WAY" titleId="shop-widget-title" onDone={()=>setLibraryOpen(false)}/>
   <p>Choose the information you want on your Shop dashboard. Your full catalogue and vendor directory stay accessible through shortcuts.</p>
   <WidgetLibrarySummary added={active.length} total={order.length} arrangeLabel="Arrange Shop" onArrange={()=>enterCanvas()}/>
   <WidgetLibraryFilter view={libraryView} onChange={setLibraryView} added={active.length} total={order.length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
   {widgetMatchCount===0?<WidgetLibraryEmptyState view={libraryView} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
   <div className={home.widgetLibraryGroups}>{portalWidgetGroups.shop.map(group=>{
    const entries=order.filter(id=>widgetGroup("shop",id)===group&&matchesWidget(id));
    return entries.length?<section key={group}><h3>{group}</h3><div className={home.widgetGallery}>{entries.map(id=>{
     const added=layout.visible.includes(id);
     return <article key={id} className={home.widgetGalleryCard}><div className={home.widgetPreview}><span><PodscapeLineIcon name={icons[id]}/></span><div><strong>{shopWidgetNames[id]}</strong><small>{widgetPurpose("shop",id)}</small></div></div><div className={home.widgetGalleryCopy}><WidgetSizePicker label={shopWidgetNames[id]} value={sizes.sizeFor(id)} options={sizes.supported(id)} onChange={size=>sizes.resize(id,size)}/><strong>{shopWidgetNames[id]}</strong><button type="button" aria-pressed={added} className={added?home.widgetRemove:home.widgetAdd} onClick={()=>added?remove(id):add(id)}>{added?"Remove":"+ Add"}</button></div></article>
    })}</div></section>:null;
   })}</div>
   <div className={home.widgetLibraryFooter}><small>{active.length} widgets · Saved on this device</small><button type="button" onClick={reset}>Reset layout</button></div>
  </div></div>:null}
 </div>
}
