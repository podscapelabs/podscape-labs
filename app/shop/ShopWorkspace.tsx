"use client";
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import {WorkspaceEditBlock,WorkspaceEditToolbar,useWorkspaceDrag} from "@/components/WorkspaceEditCanvas";
import {PortalState} from "@/components/PortalState";
import {PortalInlinePanel} from "@/components/PortalInlinePanel";
import {WidgetGrid,WidgetBulletin,useWidgetSizes,type WidgetSize} from "@/components/WidgetGrid";
import {VisualWidgetGallery} from "@/components/VisualWidgetGallery";
import {WidgetLibraryHeading} from "@/components/WidgetLibraryChrome";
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
const order:ShopWidgetId[]=["featured","categories","recent","vendors","availability","budget","sale","history"];
const defaults:ShopWidgetId[]=["featured","recent","vendors","budget"];
const icons:Record<ShopWidgetId,PodscapeIconName>={featured:"creative",categories:"grid",recent:"news",vendors:"vendor",availability:"shop",budget:"shop",sale:"shop",history:"note"};
const initial=():Layout=>({order:[...order],visible:[...defaults]});
function readLayout(key:string):Layout{
 try{
  const value=JSON.parse(localStorage.getItem(key)||"null") as Partial<Layout>|null;
  if(!value||!Array.isArray(value.order)||!Array.isArray(value.visible))return initial();
  const saved=uniqueAllowed(value.order,order);
  return {order:[...saved,...order.filter(id=>!saved.includes(id))],visible:uniqueAllowed(value.visible,order)};
 }catch{return initial()}
}
export function ShopWorkspace({scope,widgets,inlineBudget}:{scope:string;widgets:Record<ShopWidgetId,Record<WidgetSize,ReactNode>>;inlineBudget:ReactNode}){
 const router=useRouter();
 const storageKey="podscape-shop-widgets-v1:"+scope;
 const sizes=useWidgetSizes("shop",scope);
 const [layout,setLayout]=useState<Layout>(initial);
 const [ready,setReady]=useState(false);
 const [editing,setEditing]=useState(false);
 const [expandedBudget,setExpandedBudget]=useState(false);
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
 const libraryIds=order.filter(id=>widgetAllowed("shop",id));
 const widgetMatchCount=libraryIds.filter(matchesWidget).length;

 return <div className={styles.shopWorkspace} data-workspace-root="shop" onPointerMove={event=>{if(editing)dragMove(event)}} onPointerUp={()=>{if(editing)stop()}} onPointerCancel={()=>{if(editing)stop()}}>
  {editing?<WorkspaceEditToolbar title="Arrange Shop" description="Move widgets using the handles or arrows." onAdd={()=>{finishCanvas();openLibrary()}} onReset={reset} onDone={finishCanvas}/>:null}
  {expandedBudget&&!editing&&active.includes("budget")&&sizes.sizeFor("budget")==="small"?<PortalInlinePanel title="Build a mystery pack" onClose={()=>setExpandedBudget(false)}>{inlineBudget}</PortalInlinePanel>:null}
  <WidgetGrid>{active.map((id,index)=><WorkspaceEditBlock key={id} id={id} scope="shop" size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} label={shopWidgetNames[id]} index={index} count={active.length} editing={editing} dragging={dragging===id} required={false} onMove={move} onRemove={remove} begin={begin} move={dragMove} stop={stop} onLongPress={()=>enterCanvas(id)}>{id==="budget"&&sizes.sizeFor(id)==="small"?<WidgetBulletin title="Mystery Pack" icon="shop" headline="Build a pack within your budget" href="/shop?view=mystery" action="Choose cultures" onAction={()=>setExpandedBudget(v=>!v)}/>:widgets[id][sizes.sizeFor(id)]}</WorkspaceEditBlock>)}</WidgetGrid>
  
  {sizes.notice?<p role="status" className={styles.previewNotice}>{sizes.notice}</p>:null}
  {notice?<p role="status" className={styles.previewNotice}>{notice}</p>:null}
  {ready&&!editing&&!active.length?<PortalState kind="empty" title="Your Shop dashboard is empty" description="Add widgets to discover products, vendors and offers."/>:null}
  {ready&&!editing?<div className={home.addWidgetFooter}><button type="button" className={home.addWidgetButton} onClick={openLibrary}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  {libraryOpen?<dialog data-widget-library-modal aria-labelledby="shop-widget-title" className={home.homeEditorOverlay} onPointerDown={event=>{if(event.target===event.currentTarget)setLibraryOpen(false)}}><div className={`${home.widgetEditor} ${home.widgetLibrary}`} ref={dialogRef}>
   <WidgetLibraryHeading eyebrow="YOUR SHOP, YOUR WAY" titleId="shop-widget-title" onDone={()=>setLibraryOpen(false)} arrangeLabel="Arrange Shop" onArrange={()=>enterCanvas()}/>
   
   <WidgetLibraryFilter view={libraryView} onChange={setLibraryView} added={libraryIds.filter(id=>layout.visible.includes(id)).length} total={libraryIds.length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
   {widgetMatchCount===0?<WidgetLibraryEmptyState view={libraryView} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
   <div className={home.widgetLibraryGroups}><VisualWidgetGallery entries={libraryIds.filter(matchesWidget).map(id=>({id,title:shopWidgetNames[id],description:widgetPurpose("shop",id),icon:icons[id],group:widgetGroup("shop",id)||"Other",added:layout.visible.includes(id),size:sizes.sizeFor(id),options:sizes.supported(id),render:size=>id==="budget"&&size==="small"?<WidgetBulletin title="Mystery Pack" icon="shop" headline="Build a pack within your budget" href="/shop?view=mystery" action="Choose cultures"/>:widgets[id][size],onSize:size=>sizes.resize(id,size),onToggle:()=>layout.visible.includes(id)?remove(id):add(id)}))}/></div>
   
  </div></dialog>:null}
 </div>
}
