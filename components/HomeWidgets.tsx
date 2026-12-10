"use client";
import {WidgetLibraryHeading} from "@/components/WidgetLibraryChrome";

import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {pinKey,readHomePins,writeHomePins,type HomePin,type PinOption} from "./home-pins";
import styles from "./PodscapeHome.module.css";
import {moveBlock,dropBlock,visibleBlocks,uniqueAllowed} from "./workspace-layout";
import {WorkspaceEditToolbar,WorkspaceEditBlock,useWorkspaceDrag} from "./WorkspaceEditCanvas";
import {WidgetGrid,WidgetMetric,WidgetBulletin,useWidgetSizes,type WidgetSize} from "./WidgetGrid";
import {VisualWidgetGallery} from "./VisualWidgetGallery";
import {HomeCanvasEditContext} from "./HomeCanvasEditContext";
import {recordExperienceAction} from "./experience-achievements";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import {useWorkspaceEditorDialog} from "./useWorkspaceEditorDialog";
import {FirstActionEmptyState} from "./FirstActionEmptyState";
import {ARCADE_GAMES} from "@/lib/fun-zone-arcade";
import {RecentCategoryCards,type RecentGroup,type RecentItem} from "./RecentCategoryCards";
import {updateCategoryById} from "@/data/update-categories";
import {homeWidgetNames} from "./workspace-widget-labels";
import {PortalShell} from "./PortalShell";
import {RotatingUpdateWidget} from "./RotatingUpdateWidget";
import {LatestReadingWidget} from "./ReadingPortalWidgets";
import {TodayPlanWidget} from "./InteractiveWidgets";
import {HomeCareSummary} from "./HomeCareSummary";
import {HomeMarketNews} from "./HomeMarketNews";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "./WidgetLibraryFilter";
import {widgetMatchesSearch} from "./widget-library-search";
import {portalWidgetGroups,widgetAllowed,widgetGroup,widgetPurpose,widgetLibraryGroup} from "./workspace-widget-policy";

export type HomeColony={id:string;name:string;quantity:number;speciesName:string}|null;
export type HomeCollectionSummary={bins:number;population:number;species:number;wishlist:number}|null;
export type HomeProgress={level:number;exp:number}|null;
type CoreId="greeting"|"shortcuts";
type BlockId=CoreId|WidgetId;
const coreIds:CoreId[]=["greeting","shortcuts"];
const coreLabels:Record<CoreId,string>={greeting:"Welcome",shortcuts:"Shortcuts"};
const isCore=(id:BlockId):id is CoreId=>coreIds.includes(id as CoreId);
type WidgetId="collectionSummary"|"spotlight"|"recent"|"colony"|"games"|"progress"|"schedule"|"guides"|"community"|"pins"|"marketNews"|"todayPlan"|"podbound"|"shopRecent"|"newVendors";
type WidgetGroup="Discovery"|"My Keeper Tools"|"Play & Community";
type WidgetDef={name:string;description:string;icon:PodscapeIconName;group:WidgetGroup;preview:string;size:"wide"|"compact"};
const definitions:Record<WidgetId,WidgetDef>={
 shopRecent:{name:"Recent Products",description:"Latest published product updates.",icon:"shop",group:"Discovery",preview:"Recent listings",size:"wide"},
 newVendors:{name:"Newest Vendors",description:"Most recently approved vendors.",icon:"vendor",group:"Discovery",preview:"New vendor listings",size:"wide"},
 podbound:{name:"PodBound News",description:"Latest published PodBound updates.",icon:"podbound",group:"Play & Community",preview:"Card game updates",size:"compact"},
 todayPlan:{name:"My To-do List",description:"Personal reminders, not care logs.",icon:"note",group:"My Keeper Tools",preview:"Add and check off personal tasks",size:"compact"},
  collectionSummary:{name:homeWidgetNames.collectionSummary,description:"Your recorded bins, population, species and wishlist.",icon:"jar",group:"My Keeper Tools",preview:"Bins · Population · Collection · Wishlist",size:"wide"},
  spotlight:{name:"PodScape Spotlight",description:"Curated highlights from across PodScape.",icon:"leaf",group:"Discovery",preview:"Photography · Featured content",size:"wide"},
  recent:{name:homeWidgetNames.recent,description:"Latest Index records, care guides, features and platform improvements.",icon:"news",group:"Discovery",preview:"Species · Improvements · Features · More",size:"wide"},
  guides:{name:homeWidgetNames.guides,description:"Jump into a recent care guide.",icon:"book",group:"Discovery",preview:"Continue discovering husbandry",size:"compact"},
  colony:{name:homeWidgetNames.colony,description:"Quick access to your most recently updated enclosure.",icon:"jar",group:"My Keeper Tools",preview:"Colony · Species · Recorded count",size:"compact"},
  progress:{name:homeWidgetNames.progress,description:"View your level and earned EXP at a glance.",icon:"achievement",group:"My Keeper Tools",preview:"Keeper level · Earned EXP",size:"compact"},
  schedule:{name:homeWidgetNames.schedule,description:"See due, overdue and configured misting schedules.",icon:"calendar",group:"My Keeper Tools",preview:"Due today · Overdue · Scheduled",size:"wide"},
  marketNews:{name:"Market News",description:"Latest fictional headlines from The Pod Exchange, with a direct link to trade.",icon:"news",group:"Play & Community",preview:"The Leaf Street Journal · Latest headlines",size:"compact"},
  games:{name:homeWidgetNames.games,description:"Discover three games from the live arcade catalogue.",icon:"gamepad",group:"Play & Community",preview:"Three playable arcade entries",size:"wide"},
  community:{name:homeWidgetNames.community,description:"Latest published community announcement, when available.",icon:"community",group:"Play & Community",preview:"Community announcements",size:"compact"},
  pins:{name:homeWidgetNames.pins,description:"Your saved species, games and colonies in one place.",icon:"bookmark",group:"Discovery",preview:"Pinned species · Games · Colonies",size:"wide"}
};
const available=(Object.keys(definitions) as WidgetId[]).filter(id=>widgetAllowed("home",id));
const groups=portalWidgetGroups.home;
const storageKey="podscape-home-widgets-v3";
const previousKey="podscape-home-widgets-v2";
const legacyKey="podscape-home-widgets-v1";
const defaultOrder:BlockId[]=["greeting","shortcuts","spotlight","recent","progress","collectionSummary","shopRecent","newVendors","colony","games","schedule","guides","community","pins","marketNews","todayPlan","podbound"];
const defaultVisible:WidgetId[]=["spotlight","recent","collectionSummary","todayPlan"];
type Layout={order:BlockId[];visible:WidgetId[]};

function readLayout(userId?:string|null):Layout{
 try{
  const saved=localStorage.getItem(storageKey+":"+(userId||"guest"))||(!userId?localStorage.getItem(storageKey):null),previous=saved||userId?null:localStorage.getItem(previousKey),legacy=saved||previous||userId?null:localStorage.getItem(legacyKey);
  const value=JSON.parse(saved||previous||legacy||"null");
  if(!value||!Array.isArray(value.order)||!Array.isArray(value.visible))throw Error("No saved layout");
  const oldOrder=uniqueAllowed(value.order as unknown[],defaultOrder);
  const order=legacy?uniqueAllowed([...defaultOrder.filter(id=>id==="greeting"||id==="shortcuts"||id==="spotlight"),...oldOrder,...defaultOrder],defaultOrder):[...oldOrder,...defaultOrder.filter(id=>!oldOrder.includes(id))];
  const visible=uniqueAllowed(["spotlight",...value.visible],available);
  return {order,visible};
 }catch{return {order:[...defaultOrder],visible:[...defaultVisible]}}
}

export function HomeWidgets({podboundNews=[],shopProducts=[],newestVendors=[],recentGroups,colony,progress,collectionSummary,careBinIds,latestCommunity,pinOptions,userId,greeting,search,shortcuts,spotlight}:{podboundNews?:RecentItem[];shopProducts?:(RecentItem&{priceCurrency?:string})[];newestVendors?:RecentItem[];recentGroups:RecentGroup[];colony:HomeColony;progress:HomeProgress;collectionSummary?:HomeCollectionSummary;careBinIds?:string[]|null;latestCommunity?:RecentItem|null;pinOptions:PinOption[];userId:string|null;greeting:ReactNode;search:ReactNode;shortcuts:ReactNode;spotlight:ReactNode}){
  const [layout,setLayout]=useState<Layout>({order:defaultOrder,visible:defaultVisible});
  const sizes=useWidgetSizes("home",userId||"guest");
  const [editing,setEditing]=useState(false);
  const [libraryView,setLibraryView]=useState<WidgetLibraryView>("available");
 const [widgetQuery,setWidgetQuery]=useState("");
  const [canvasEditing,setCanvasEditing]=useState(false);
  const [pins,setPins]=useState<HomePin[]>([]);
  const [loadedScope,setLoadedScope]=useState<string|null>(null);
  const hydrated=loadedScope===(userId||"guest");
  const dialogRef=useWorkspaceEditorDialog(editing,()=>setEditing(false));
  const returnFocus=useRef<HTMLElement|null>(null);
  // The editor inserts a toolbar and block handles above the held block.
  // Keep that exact block at its original viewport position when the layout expands.
  const editAnchor=useRef<{id:BlockId;top:number}|null>(null);
  const enterCanvas=(id?:BlockId)=>{
    if(id){
      const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="home"]')).find(node=>node.dataset.workspaceBlock===id);
      editAnchor.current=block?{id,top:block.getBoundingClientRect().top}:null;
    }else editAnchor.current=null;
    setCanvasEditing(true);
    setEditing(false);
  };
  useLayoutEffect(()=>{
    if(!canvasEditing||!editAnchor.current)return;
    const {id,top}=editAnchor.current;
    editAnchor.current=null;
    const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="home"]')).find(node=>node.dataset.workspaceBlock===id);
    if(!block)return;
    const difference=block.getBoundingClientRect().top-top;
    if(Math.abs(difference)>1)window.scrollBy({top:difference,behavior:"instant"});
  },[canvasEditing]);
  useEffect(()=>{
    const refresh=()=>setPins(readHomePins(userId));
    refresh();
    window.addEventListener("storage",refresh);
    window.addEventListener("podscape-home-pins-changed",refresh);
    return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("podscape-home-pins-changed",refresh)};
  },[userId]);
  useLayoutEffect(()=>{
    const refresh=()=>setLayout(readLayout(userId));
    refresh();setLoadedScope(userId||"guest");
    window.addEventListener("podscape-home-widgets-changed",refresh);
    return ()=>window.removeEventListener("podscape-home-widgets-changed",refresh);
  },[userId]);
  useEffect(()=>{
    const open=()=>enterCanvas();
    window.addEventListener("podscape-edit-home",open);
    return ()=>window.removeEventListener("podscape-edit-home",open);
  },[]);
  const close=()=>setEditing(false);
  const finishCanvas=()=>{stopDrag();editAnchor.current=null;setCanvasEditing(false)};
  const resetToDefault=()=>{if(!confirmWorkspaceReset("home"))return false;stopDrag();sizes.reset();update({order:[...defaultOrder],visible:[...defaultVisible]});return true};
  const update=(next:Layout)=>{
    setLayout(next);
    try{localStorage.setItem(storageKey+":"+(userId||"guest"),JSON.stringify(next));window.dispatchEvent(new Event("podscape-home-widgets-changed"))}catch{}
    if(userId&&JSON.stringify(next)!==JSON.stringify(layout))void recordExperienceAction("home_personalized",{order:next.order,visible:next.visible});
  };
  const add=(id:WidgetId)=>update({...layout,order:layout.order.includes(id)?layout.order:[...layout.order,id],visible:[...layout.visible.filter(item=>item!==id),id]});
  const remove=(id:WidgetId)=>id==="spotlight"?undefined:update({...layout,visible:layout.visible.filter(item=>item!==id)});
  const move=(id:BlockId,direction:number)=>update({...layout,order:moveBlock(layout.order,layout.visible,id,direction)});
  const reorder=(from:BlockId,to:BlockId)=>update({...layout,order:dropBlock(layout.order,from,to)});
  const visible=visibleBlocks(layout.order,layout.visible,coreIds).filter(id=>!isCore(id)&&id!=="spotlight");
  const {dragging,begin:beginDrag,move:moveDrag,stop:stopDrag}=useWorkspaceDrag<BlockId>("home",visible,reorder);
  const optionsByKey=new Map(pinOptions.map(item=>[pinKey(item),item]));
  const activePins=pins.flatMap(p=>{const option=optionsByKey.get(pinKey(p));return option?[option]:[]});
  const removePin=(pin:HomePin)=>{const next=pins.filter(p=>pinKey(p)!==pinKey(pin));writeHomePins(userId,next);setPins(next)};
  const homeRecentGroups=recentGroups.filter(group=>group.category!=="shop_vendors"&&group.category!=="fun_podbound");
  const productTitles=new Set(shopProducts.map(item=>item.title.trim().toLocaleLowerCase()));
  const newsWithoutProducts=podboundNews.filter(item=>!productTitles.has(item.title.trim().toLocaleLowerCase()));
  const distinctNews=layout.visible.includes("shopRecent")&&newsWithoutProducts.length?newsWithoutProducts:podboundNews;
  const guide=recentGroups.find(group=>group.category==="field_guide")?.items[0];
  const compact=(id:WidgetId,icon:PodscapeIconName,eyebrow:string,title:string,description:string,href:string,cta:string)=>(
    <Link href={href} className={`${styles.widgetCard} ${styles.widgetActionCard}`} key={id} aria-label={`${definitions[id].name}: ${title}. ${description}. ${cta}`}>
      <span className={styles.widgetSymbol} aria-hidden="true"><PodscapeLineIcon name={icon}/></span>
      <div><small>{eyebrow}</small><h3>{title}</h3><p>{description}</p></div>
      <span className={styles.widgetActionArrow} aria-hidden="true"><PodscapeLineIcon name="arrow-right"/></span>
    </Link>
  );
 const renderWidget=(id:WidgetId,size:WidgetSize)=>{

      if(id==="podbound"&&size==="large")return <LatestReadingWidget title="PodBound News" icon="podbound" entries={distinctNews.slice(0,3).map((item,i)=>({id:String(i),title:item.title,detail:item.description,href:item.href,image:item.image,imageFit:item.imageFit}))} allHref="/podbound" empty="Explore the PodBound card gallery"/>;
      if(id==="podbound")return <RotatingUpdateWidget title="PodBound News" icon="podbound" items={distinctNews} href="/podbound" empty="Explore the PodBound card gallery"/>;
      if(id==="todayPlan")return <TodayPlanWidget key={userId||"guest"} scope={userId||"guest"} size={size}/>;
      if(id==="collectionSummary"&&size!=="large")return <WidgetMetric title="My Collection" icon="jar" metrics={collectionSummary?(size==="small"?[{label:"Recorded pods",value:collectionSummary.population}]:[{label:"Recorded pods",value:collectionSummary.population},{label:"Bins",value:collectionSummary.bins},{label:"Species",value:collectionSummary.species}]):[{label:"Unavailable",value:"—"}]} href="/keeper" action="Manager"/>;
      if(id==="progress"&&size!=="large")return <WidgetMetric title="My Progress" icon="achievement" metrics={[{label:"Level",value:progress?.level??"—"},...(progress? [{label:"Lifetime EXP",value:progress.exp}]:[])]} href="/account/progress" action="Progress" progress={progress&&size!=="small"?{value:progress.exp-100*(progress.level-1)**2,max:100*progress.level**2-100*(progress.level-1)**2,label:`${Math.max(0,100*progress.level**2-progress.exp).toLocaleString("en-CA")} EXP to level ${progress.level+1}`}:undefined}/>;
      if(id==="colony"&&size==="small")return <WidgetMetric title={colony?.name||"My Colony"} icon="jar" metrics={[{label:colony?"Recorded pods":"No colony yet",value:colony?.quantity??"—"}]} href={colony?"/keeper/"+colony.id:"/keeper/new"} action={colony?"Open bin":"Add bin"}/>;
      if(id==="shopRecent"||id==="newVendors"){const items=id==="shopRecent"?shopProducts.map(item=>({...item,label:[item.label,item.priceCurrency].filter(Boolean).join(" ")})):newestVendors;const title=definitions[id].name;const href=id==="shopRecent"?"/shop?view=recent":"/shop/vendors";return size==="large"?<LatestReadingWidget title={title} icon={definitions[id].icon} entries={items.map((item,i)=>({id:String(i),title:item.title,detail:id==="shopRecent"?item.label||item.description:item.description,href:item.href,image:item.image,imageFit:item.imageFit}))} allHref={href} empty="No published entries yet."/>:<RotatingUpdateWidget title={title} icon={definitions[id].icon} items={items} href={href} empty="No published entries yet."/>}
      if(id==="recent"&&size!=="large"){
        const items=[...homeRecentGroups].sort((a,b)=>Date.parse(b.newestAt)-Date.parse(a.newestAt)).flatMap(group=>group.items.map(item=>({...item,category:group.category,label:group.category==="leaf_ledger"?"Index":updateCategoryById[group.category].label})));
        const distinct=items.filter(item=>!productTitles.has(item.title.trim().toLocaleLowerCase()));
        return <RotatingUpdateWidget title="Recently Updated" icon="news" items={layout.visible.includes("shopRecent")&&distinct.length?distinct:items} href="/updates" empty="No recent updates"/>;
      }
      if(id==="pins"&&size!=="large")return <WidgetMetric title="Favorites" icon="bookmark" metrics={[{label:"Pinned items",value:activePins.length},...(size==="medium"&&activePins[0]?[{label:"First favorite",value:activePins[0].title}]:[])]} href={activePins[0]?.href||"/menu"} action={activePins[0]?"Open favorite":"Explore"}/>;
      if(id==="colony"&&size==="medium")return <WidgetMetric title={colony?.name||"My Colony"} icon="jar" metrics={colony?[{label:"Recorded pods",value:colony.quantity},{label:"Species",value:colony.speciesName}]:[{label:"No colony yet",value:"—"}]} href={colony?"/keeper/"+colony.id:"/keeper/new"} action={colony?"Open bin":"Add bin"}/>;
      if(id==="guides"&&size!=="large")return <RotatingUpdateWidget title="Field Guide" icon="book" items={recentGroups.filter(group=>group.category==="field_guide").flatMap(group=>group.items)} href="/field-guide" empty="Explore husbandry guides"/>;
      if(id==="community"&&size!=="large")return <WidgetBulletin title="Community" icon="community" headline={latestCommunity?.title||"No community announcements yet"} href={latestCommunity?.href||"/community"} action="Explore"/>;
      if(id==="games"&&size!=="large"){const game=ARCADE_GAMES.filter(g=>g.category!=="Simulations")[0];return <WidgetBulletin title="Play a Little" icon="gamepad" headline={game?.title||"Explore games"} label={size==="medium"?game?.category:undefined} href={game?.href||"/fun-zone"} action="Play"/>;}
      if(id==="colony"&&size==="large")return <WidgetMetric title={colony?.name||"My Colony"} icon="jar" metrics={colony?[{label:"Recorded pods",value:colony.quantity},{label:"Species",value:colony.speciesName}]:[{label:"No colony yet",value:"—"}]} href={colony?"/keeper/"+colony.id:"/keeper/new"} action={colony?"Open bin":"Add bin"} note="Most recently updated enclosure."/>; 
      if(id==="guides"&&size==="large")return <section className={styles.summaryWidget}><div className={styles.summaryWidgetHeading}><h2>Field Guide</h2><Link href="/field-guide">All guides →</Link></div><div className={styles.widgetMiniList}>{(recentGroups.find(group=>group.category==="field_guide")?.items||[]).slice(0,3).map((item,i)=><Link key={i} href={item.href}><span><strong>{item.title}</strong><small>{item.description}</small></span></Link>)}</div>{!guide?<p>No recent guide updates.</p>:null}</section>;
      if(id==="community"&&size==="large")return <section className={styles.summaryWidget}><div className={styles.summaryWidgetHeading}><h2>Community</h2><Link href="/community">Explore →</Link></div>{latestCommunity?<div className={styles.widgetMiniList}><Link href={latestCommunity.href}><span><strong>{latestCommunity.title}</strong><small>{latestCommunity.description}</small></span></Link></div>:<p>No community announcements yet.</p>}</section>;
      if(id==="spotlight"&&size!=="large")return <WidgetBulletin title="PodScape Spotlight" icon="leaf" headline="Discover featured highlights" description={size==="medium"?"Curated photography and stories from PodScape.":undefined} href="/updates" action="Explore"/>;
      if(id==="spotlight")return spotlight ? <div key={id} className={styles.homeBlock}>{spotlight}</div> : <section className={styles.section}><div className={styles.heading}><h2>PodScape Spotlight</h2></div><p className={styles.widgetLibraryEmpty}>New highlights will appear here when published.</p></section>;
      if(id==="pins")return <section className={styles.section} key={id} aria-label={definitions.pins.name}>
        <div className={styles.heading}><h2>{definitions.pins.name}</h2><Link href="/menu">Discover →</Link></div>
        {activePins.length?<div className={styles.pinnedGrid}>{activePins.map(item=><article key={pinKey(item)} className={styles.pinnedCard}>
          <span className={styles.pinnedIcon}><PodscapeLineIcon name={item.kind==="colony"?"jar":item.kind==="game"?"creative":"leaf"}/></span>
          <div><small>{item.kind==="colony"?"MY COLONY":item.kind==="game"?"FAVORITE GAME":"SPECIES"}</small><strong>{item.title}</strong><p>{item.description}</p></div>
          <Link href={item.href} aria-label={`Open ${item.title}`}>Open ↗</Link>
          <button type="button" onClick={()=>removePin(item)} aria-label={`Remove ${item.title} from favorites`}>×</button>
        </article>)}</div>:
        pins.length?<div className={styles.widgetPinEmpty}><p>Some pinned items are no longer available to this account.</p><Link href="/menu">Explore PodScape →</Link></div>:<div className={styles.favoritesWelcome}><span className={styles.favoritesWelcomeIcon} aria-hidden="true"><PodscapeLineIcon name="bookmark"/></span><div className={styles.favoritesWelcomeBody}><strong>Your favorites live here.</strong><p>Pin species, colonies or games for one-tap access.</p><nav aria-label="Explore favorite things"><Link href="/ledger">Explore species <PodscapeLineIcon name="arrow-right"/></Link><Link href="/fun-zone">Browse games</Link></nav></div></div>}
      </section>;

      if(id==="recent")return <section className={styles.section} key={id} aria-label={definitions.recent.name}>
        <div className={styles.heading}><h2>{definitions.recent.name}</h2>{homeRecentGroups.length>1?<span className={styles.spotlightHint}>Browse by category <span aria-hidden="true">↔</span></span>:null}</div>
        {homeRecentGroups.length?<RecentCategoryCards groups={homeRecentGroups}/>:<FirstActionEmptyState icon="news" eyebrow={definitions.recent.name.toUpperCase()} title="There’s more to explore." description="New updates will appear here when published. In the meantime, discover species and keeper resources across PodScape." primary={{href:"/ledger",label:"Explore species"}} secondary={{href:"/field-guide",label:"Read guides"}} compact/>}
      </section>;
      if(id==="collectionSummary")return <section className={styles.summaryWidget} aria-label={definitions.collectionSummary.name}><div className={styles.summaryWidgetHeading}><h2>{definitions.collectionSummary.name}</h2><PodscapeLineIcon name="jar"/></div>{collectionSummary?<div className={styles.summaryWidgetGrid}>{[{name:"Bins",value:collectionSummary.bins,href:"/keeper/collection"},{name:"Recorded pods",value:collectionSummary.population,href:"/keeper"},{name:"My species",value:collectionSummary.species,href:"/ledger?view=collection"},{name:"Wishlist",value:collectionSummary.wishlist,href:"/ledger?view=wishlist"}].map(item=><Link href={item.href} key={item.name}><strong>{item.value.toLocaleString("en-CA")}</strong><small>{item.name}</small></Link>)}</div>:<p>{userId?"Collection totals are unavailable right now.":"Sign in to see your own collection totals."} <Link href={userId?"/keeper":"/account/login"}>{userId?"Open Manager":"Sign in"} →</Link></p>}</section>;
      if(id==="marketNews")return <HomeMarketNews size={size}/>;
      if(id==="games")return <section className={styles.summaryWidget} aria-label={definitions.games.name}><div className={styles.summaryWidgetHeading}><h2>{definitions.games.name}</h2><Link href="/fun-zone">All games →</Link></div><div className={styles.widgetMiniList}>{ARCADE_GAMES.filter(game=>game.category!=="Simulations").slice(0,3).map(game=><Link href={game.href} key={game.key}><PodscapeLineIcon name={game.icon}/><span><strong>{game.title}</strong><small>{game.category}</small></span><PodscapeLineIcon name="arrow-right"/></Link>)}</div></section>;
      if(id==="progress")return <WidgetMetric title="My Progress" icon="achievement" metrics={[{label:"Keeper level",value:progress?.level??"—"},{label:"Lifetime EXP",value:progress?.exp.toLocaleString("en-CA")??"—"}]} note="Explore achievements and milestones in My Progress." href="/account/progress" action="View progress"/>;
      if(id==="schedule")return <HomeCareSummary binIds={careBinIds??null} userId={userId} size={size}/>;
      if(id==="guides")return compact(id,"book",definitions.guides.name.toUpperCase(),guide?.title||"Explore field guides",guide?.description||"Care, husbandry and habitat resources.",guide?.href||"/field-guide",guide?"Read guide":"Browse guides");
      return <section className={styles.summaryWidget} aria-label={definitions.community.name}><div className={styles.summaryWidgetHeading}><h2>{definitions.community.name}</h2><Link href="/community">Community →</Link></div>{latestCommunity?<div className={styles.widgetMiniList}><Link href={latestCommunity.href}><PodscapeLineIcon name="community"/><span><strong>{latestCommunity.title}</strong><small>{latestCommunity.description}</small></span><PodscapeLineIcon name="arrow-right"/></Link></div>:<p>No community announcements yet. <Link href="/community">Community →</Link></p>}</section>;
    };
 const matchesWidget=(id:WidgetId)=>widgetMatchesView(layout.visible.includes(id),libraryView)&&widgetMatchesSearch(widgetQuery,definitions[id].name,definitions[id].description,definitions[id].preview,widgetGroup("home",id),widgetPurpose("home",id));
 const widgetMatchCount=available.filter(id=>id!=="spotlight"&&matchesWidget(id)).length;

  const layoutReady=hydrated&&sizes.ready;
  return <HomeCanvasEditContext.Provider value={canvasEditing}><section className={`${styles.widgetArea} ${canvasEditing?styles.homeCanvasEditing:""}`} aria-label="Your customizable homepage" data-workspace-root="home" onPointerMove={event=>{if(canvasEditing)moveDrag(event)}} onPointerUp={()=>{if(canvasEditing)stopDrag()}} onPointerCancel={()=>{if(canvasEditing)stopDrag()}}>
{layoutReady&&!canvasEditing&&<button type="button" className={styles.desktopDashboardEdit} onClick={()=>enterCanvas()} aria-label="Edit Home dashboard"><PodscapeLineIcon name="edit"/> Edit Home</button>}
    {canvasEditing?<WorkspaceEditToolbar title="Arrange Home" description="Arrange widgets below your fixed portal header." onAdd={()=>{finishCanvas();returnFocus.current=document.activeElement as HTMLElement;setWidgetQuery("");setLibraryView("all");setEditing(true)}} onReset={resetToDefault} onDone={finishCanvas}/>:null}
    {editing&&<dialog data-widget-library-modal aria-labelledby="widget-library-title" className={styles.homeEditorOverlay} onPointerDown={event=>{if(event.target===event.currentTarget)close()}}>
      <div className={`${styles.widgetEditor} ${styles.widgetLibrary}`} id="podscape-home-widget-editor" ref={dialogRef}>
        <WidgetLibraryHeading eyebrow="YOUR LITTLE WORLD, YOUR WAY" titleId="widget-library-title" onDone={close} arrangeLabel="Arrange Home" onArrange={()=>{close();setCanvasEditing(true)}}/>
        
        <WidgetLibraryFilter view={libraryView} onChange={setLibraryView} added={available.filter(id=>id!=="spotlight"&&layout.visible.includes(id)).length} total={available.filter(id=>id!=="spotlight").length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
          {widgetMatchCount===0?<WidgetLibraryEmptyState view={libraryView} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
          <div className={styles.widgetLibraryGroups}><VisualWidgetGallery entries={available.filter(id=>id!=="spotlight"&&matchesWidget(id)).map(id=>({id,title:definitions[id].name,description:widgetPurpose("home",id),icon:definitions[id].icon,group:widgetLibraryGroup("home",id,layout.visible.includes(id)),added:layout.visible.includes(id),size:sizes.sizeFor(id),options:sizes.supported(id),render:size=>renderWidget(id,size),onSize:size=>sizes.resize(id,size),onToggle:()=>layout.visible.includes(id)?remove(id):add(id)}))}/></div>
        
      </div>
    </dialog>}
    <PortalShell title="Home" icon="home" destination={greeting} search={search} shortcuts={shortcuts}/>
    {renderWidget("spotlight","large")}
    {layoutReady?<WidgetGrid>{visible.map((id,index)=><WorkspaceEditBlock key={id} id={id} scope="home" size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} label={isCore(id)?coreLabels[id]:definitions[id].name} index={index} count={visible.length} editing={canvasEditing} dragging={dragging===id} required={isCore(id)} onMove={move} onRemove={id=>{if(!isCore(id))remove(id)}} begin={beginDrag} move={moveDrag} stop={stopDrag} interactiveChildren={false} onLongPress={()=>enterCanvas(id)}>
      {renderWidget(id as WidgetId,sizes.sizeFor(id))}
    </WorkspaceEditBlock>)}</WidgetGrid>:null}
    {sizes.notice?<p role="status">{sizes.notice}</p>:null}
    {layoutReady&&!canvasEditing?<div className={styles.addWidgetFooter}><button type="button" className={styles.addWidgetButton} onClick={()=>{returnFocus.current=document.activeElement as HTMLElement;setWidgetQuery("");setLibraryView("all");setEditing(true)}}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  </section></HomeCanvasEditContext.Provider>;
}
