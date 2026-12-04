"use client";
import {WidgetLibraryHeading,WidgetLibrarySummary} from "@/components/WidgetLibraryChrome";
import {PortalShell} from "@/components/PortalShell";
import shellStyles from "@/components/PortalShell.module.css";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import {WorkspaceEditBlock,WorkspaceEditToolbar,useWorkspaceDrag} from "@/components/WorkspaceEditCanvas";
import {DiscoveryWidget} from "@/components/InteractiveWidgets";
import {WidgetGrid,WidgetMetric,WidgetSizePicker,useWidgetSizes} from "@/components/WidgetGrid";
import {dropBlock,moveBlock,uniqueAllowed,visibleBlocks} from "@/components/workspace-layout";
import {useWorkspaceEditorDialog} from "@/components/useWorkspaceEditorDialog";
import {confirmWorkspaceReset} from "@/components/workspace-edit-standards";
import {WidgetLibraryFilter,WidgetLibraryEmptyState,widgetMatchesView,type WidgetLibraryView} from "@/components/WidgetLibraryFilter";
import {widgetMatchesSearch} from "@/components/widget-library-search";
import {portalWidgetGroups,widgetAllowed,widgetGroup,widgetPurpose} from "@/components/workspace-widget-policy";
import {ARCADE_CATEGORIES,ARCADE_GAMES,ARCADE_GAME_KEYS,ARCADE_LAYOUT_KEY,GAME_FAVOURITES_KEY,categoryCounts,normaliseFavourites,type ArcadeCategory,type ArcadeGame} from "@/lib/fun-zone-arcade";
import {FunZoneCarousel} from "./FunZoneCarousel";
import {PodExchangeWatchlist} from "./PodExchangeWatchlist";
import {FunZoneRankingsSpotlight} from "./FunZoneRankingsSpotlight";
import styles from "./fun-zone-portal.module.css";
import homeEditStyles from "@/components/PodscapeHome.module.css";

type CoreWidget="rankings"|"featured"|"categories"|"favourites"|"progress"|"exchange"|"surprise";
type WidgetKey=CoreWidget|`game:${string}`;
type SavedLayout={order:WidgetKey[];visible:WidgetKey[]};
const defaultOrder:WidgetKey[]=["featured","categories","rankings","exchange","favourites","progress","surprise",...ARCADE_GAME_KEYS.map(key=>`game:${key}` as const)];
const defaultVisible:WidgetKey[]=["featured","categories","rankings","exchange"];
const widgetNames:Record<CoreWidget,string>={rankings:"Rankings Spotlight",featured:"Featured Games",categories:"Game Categories",favourites:"My Favourite Games",progress:"My Play Progress",exchange:"Duck Bucks Watchlist",surprise:"Surprise Me"};
const widgetIcons:Record<CoreWidget,PodscapeIconName>={rankings:"trophy",featured:"gamepad",categories:"grid",favourites:"bookmark",progress:"achievement",exchange:"gamepad",surprise:"gamepad"};
function label(id:WidgetKey):string{return id.startsWith("game:")?ARCADE_GAMES.find(game=>game.key===id.slice(5))?.title||id:widgetNames[id as CoreWidget];}
function icon(id:WidgetKey):PodscapeIconName{return id.startsWith("game:")?ARCADE_GAMES.find(game=>game.key===id.slice(5))?.icon||"gamepad":widgetIcons[id as CoreWidget];}
function readStored<T>(key:string,fallback:T):T{
 try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:fallback;}catch{return fallback;}
}
function readLayout(key:string):SavedLayout{
 const value=readStored<Partial<SavedLayout>|null>(key,null);
 if(!value||!Array.isArray(value.order)||!Array.isArray(value.visible))return {order:[...defaultOrder],visible:[...defaultVisible]};
 const order=uniqueAllowed(value.order,defaultOrder);
 const visible=uniqueAllowed(value.visible,defaultOrder);
 // Introduce Rankings Spotlight once for saved legacy layouts. After that,
 // a user's explicit removal stays removed (the order still includes its ID).
 if(!order.includes("rankings")){
  return {order:["rankings",...order,...defaultOrder.filter(id=>!order.includes(id)&&id!=="rankings")],
   visible:["rankings",...visible]};
 }
 return {order:[...order,...defaultOrder.filter(id=>!order.includes(id))],visible};
}
function GameCard({game,isFavourite,onToggle,compact=false}:{game:ArcadeGame;isFavourite:boolean;onToggle:(key:string)=>void;compact?:boolean}){
 return <article className={`${styles.gameCard} ${compact?styles.compactGame:""}`}>
  <span className={styles.gameIcon} aria-hidden="true"><PodscapeLineIcon name={game.icon}/></span>
  <div className={styles.gameInfo}>
   <span className={styles.gameType}>{game.category}{game.beta?" · BETA":""}</span>
   <h3><Link href={game.href}>{game.title}</Link></h3>
   {!compact?<p>{game.description}</p>:null}
  </div>
  <div className={styles.gameActions}>
   <button type="button" onClick={()=>onToggle(game.key)} aria-label={isFavourite?`Remove ${game.title} from favourites`:`Add ${game.title} to favourites`} aria-pressed={isFavourite} title={isFavourite?"Remove favourite":"Add favourite"}><PodscapeLineIcon name="heart"/></button>
   <Link href={game.href} aria-label={`Play ${game.title}`} title={`Play ${game.title}`}>→</Link>
  </div>
 </article>;
}
export function FunZonePortal({userId,completedByGame,trackingAvailable,exp}:{userId:string|null;completedByGame:Record<string,number>;trackingAvailable:boolean;exp:number;}){
 const scopeKey=userId||"guest";
 const sizes=useWidgetSizes("fun-zone",scopeKey);
 const layoutKey=ARCADE_LAYOUT_KEY+":"+scopeKey;
 const favoritesKey=GAME_FAVOURITES_KEY+":"+scopeKey;
 const [layout,setLayout]=useState<SavedLayout>({order:[...defaultOrder],visible:[...defaultVisible]});
 const [favourites,setFavourites]=useState<string[]>([]);
 const [hydrated,setHydrated]=useState(false);
 const [gameQuery,setGameQuery]=useState("");
 const [category,setCategory]=useState<ArcadeCategory>("Word Games");
 const [editing,setEditing]=useState(false);
 const [libraryOpen,setLibraryOpen]=useState(false);
 const [shortcutPanel,setShortcutPanel]=useState<"categories"|"favourites"|null>(null);
 const [libraryView,setLibraryView]=useState<WidgetLibraryView>("available");
 const [widgetQuery,setWidgetQuery]=useState("");
 const dialogRef=useWorkspaceEditorDialog(libraryOpen,()=>setLibraryOpen(false));
 const editAnchor=useRef<{id:WidgetKey;top:number}|null>(null);
 const enterCanvas=(id?:WidgetKey)=>{
  if(id){
   const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="fun-zone"]')).find(node=>node.dataset.workspaceBlock===id);
   editAnchor.current=block?{id,top:block.getBoundingClientRect().top}:null;
  }else editAnchor.current=null;
  setLibraryOpen(false);
  setEditing(true);
 };
 useLayoutEffect(()=>{
  if(!editing||!editAnchor.current)return;
  const {id,top}=editAnchor.current;
  editAnchor.current=null;
  const block=Array.from(document.querySelectorAll<HTMLElement>('[data-workspace-scope="fun-zone"]')).find(node=>node.dataset.workspaceBlock===id);
  if(!block)return;
  const delta=block.getBoundingClientRect().top-top;
  if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:"instant"});
 },[editing]);
 const finishCanvas=()=>{stopDrag();editAnchor.current=null;setEditing(false)};
 useEffect(()=>{
  setLayout(readLayout(layoutKey));
  setFavourites(normaliseFavourites(readStored<unknown>(favoritesKey,[])));
  setHydrated(true);
 },[layoutKey,favoritesKey]);
 const saveLayout=(next:SavedLayout)=>{
  setLayout(next);
  try{localStorage.setItem(layoutKey,JSON.stringify(next));}catch{/* Local-only beta */}
 };
 const toggleFavourite=(key:string)=>{
  const next=favourites.includes(key)?favourites.filter(id=>id!==key):[...favourites,key];
  setFavourites(next);
  try{localStorage.setItem(favoritesKey,JSON.stringify(next));}catch{/* Local-only beta */}
 };
 const add=(id:WidgetKey)=>{if(!widgetAllowed("fun-zone",id)||!defaultOrder.includes(id))return;saveLayout({order:layout.order.includes(id)?layout.order:[...layout.order,id],visible:[...layout.visible.filter(x=>x!==id),id]});};
 const remove=(id:WidgetKey)=>saveLayout({...layout,visible:layout.visible.filter(x=>x!==id)});
 const reset=()=>{
  if(!confirmWorkspaceReset("fun-zone"))return;
  stopDrag();sizes.reset();saveLayout({order:[...defaultOrder],visible:[...defaultVisible]});
 };
 const active=visibleBlocks(layout.order,layout.visible);
 const reorder=(from:WidgetKey,to:WidgetKey)=>saveLayout({...layout,order:dropBlock(layout.order,from,to)});
 const {dragging,begin:beginDrag,move:moveDrag,stop:stopDrag}=useWorkspaceDrag<WidgetKey>("fun-zone",active,reorder);
 const move=(id:WidgetKey,dir:number)=>saveLayout({...layout,order:moveBlock(layout.order,layout.visible,id,dir)});
 const favouriteGames=favourites.flatMap(key=>{const game=ARCADE_GAMES.find(g=>g.key===key);return game?[game]:[]});
 const done=Object.values(completedByGame).reduce((sum,n)=>sum+n,0);
 const renderWidget=(id:WidgetKey,override?: "large")=>{
  const size=override||sizes.sizeFor(id);
  if(id==="progress"&&size!=="large")return <WidgetMetric title="My Play Progress" icon="achievement" metrics={[{label:"Lifetime EXP",value:userId?exp:"—"},...(size==="medium"?[{label:"Completed",value:trackingAvailable?done:"—"}]:[])]} href="/account/progress" action="Progress"/>;
  if(id==="favourites"&&size!=="large")return <WidgetMetric title="My Games" icon="bookmark" metrics={[{label:"Saved games",value:favouriteGames.length},...(size==="medium"&&favouriteGames[0]?[{label:"First favorite",value:favouriteGames[0].title}]:[])]} onAction={()=>setShortcutPanel("favourites")} action="View games"/>;
  if(id==="surprise")return <DiscoveryWidget title="Surprise Me" icon="gamepad" size={size} choices={ARCADE_GAMES.map(game=>({id:game.key,title:game.title,href:game.href,group:game.category,detail:game.category}))} action="Play"/>;
  if(id==="rankings")return <FunZoneRankingsSpotlight size={size}/>;
  if(id==="featured")return <FunZoneCarousel/>;
  if(id==="categories"&&size!=="large")return <WidgetMetric title="Game Categories" icon="grid" metrics={[{label:"Playable games",value:ARCADE_GAMES.length},...(size==="medium"?[{label:"Categories",value:ARCADE_CATEGORIES.length}]:[])]} onAction={()=>setShortcutPanel("categories")} action="Browse games"/>;
  if(id==="categories")return <section className={styles.card} aria-label="Game categories">
   <div className={styles.blockTitle}><div><h2>Pick a game.</h2></div><span className={styles.subtle}>{ARCADE_GAMES.length} games</span></div>
   <details className={styles.learningTrail} aria-label="Suggested beginner learning path"><summary><span>New here? Start with the basics</span><PodscapeLineIcon name="arrow-right"/></summary>
    <div><span className={styles.learningTrailEyebrow}>NEW TO THE HOBBY?</span><strong>Start simple. Learn as you play.</strong><p>These games introduce everyday keeper words before the more scientific challenges.</p></div>
    <div className={styles.learningTrailLinks}>
     <Link href="/fun-zone/species-quiz">1 · Isopod basics</Link>
     <Link href="/fun-zone/word-search">2 · Spot familiar words</Link>
     <Link href="/fun-zone/word-of-the-week">3 · Learn vocabulary</Link>
     <Link href="/fun-zone/colony-connections">4 · Connect the ideas</Link>
    </div>
   </details>
   <div className={styles.categoryGrid}>{ARCADE_CATEGORIES.map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>setCategory(item)}>
    <span className={styles.categoryIcon}><PodscapeLineIcon name={item==="Word Games"?"letters":item==="Puzzles & Logic"?"connections":item==="Trivia & Knowledge"?"quiz":item==="Simulations"?"gamepad":"podbound"}/></span>
    <strong>{item}</strong><small>{item==="PodBound"?"Card game project":`${categoryCounts[item]} ${categoryCounts[item]===1?"game":"games"}`}</small>
   </button>)}</div>
   <div className={styles.categoryListing}><div className={styles.categoryHeading}><h3>{category}</h3></div>
    {category==="PodBound"?<div className={styles.inlineLinks}><Link href="/podbound">Explore PodBound →</Link><Link href="/podbound/cards">Card catalogue →</Link></div>:ARCADE_GAMES.filter(game=>game.category===category).length?<div className={styles.categoryGames}>{ARCADE_GAMES.filter(game=>game.category===category).map(game=><GameCard key={game.key} game={game} isFavourite={favourites.includes(game.key)} onToggle={toggleFavourite}/>)}</div>:<p className={styles.empty}>More games are coming to this category.</p>}
   </div>
  </section>;
  if(id==="favourites")return <section className={styles.card} aria-label="Your favourite games"><div className={styles.blockTitle}><div><h2>My Games</h2></div><span className={styles.subtle}>{favouriteGames.length} saved</span></div>
    {favouriteGames.length?<div className={styles.favouritesGrid}>{favouriteGames.map(game=><GameCard key={game.key} game={game} compact isFavourite onToggle={toggleFavourite}/>)}</div>:<p className={styles.empty}>Save a game with the heart icon to keep it here. Puzzle progress stays separate.</p>}
   </section>;
  if(id==="progress")return <section className={styles.card} aria-label="Game progress"><div className={styles.blockTitle}><div><h2>My Play Progress</h2></div><PodscapeLineIcon name="achievement"/></div>
   <div className={styles.statGrid}><div><strong>{userId?exp.toLocaleString("en-CA"):"—"}</strong><small>Lifetime EXP</small></div><div><strong>{trackingAvailable?done:"—"}</strong><small>Puzzles completed</small></div></div>
   <div className={styles.inlineLinks}><Link href="/account/progress">View My Progress →</Link></div>
  </section>;
  if(id==="exchange")return <PodExchangeWatchlist size={size}/>;
  if(id.startsWith("game:")){
   const game=ARCADE_GAMES.find(g=>g.key===id.slice(5));
   if(game&&size!=="large")return <WidgetMetric title={game.title} icon={game.icon} metrics={[{label:trackingAvailable?"Recorded completions":game.category,value:trackingAvailable?(completedByGame[game.key]||0):"—"},...(size==="medium"?[{label:"Category",value:game.category}]:[])]} href={game.href} action="Play"/>;
   return game?<section className={styles.card} aria-label={game.title}><div className={styles.blockTitle}><div><h2>{game.title}</h2></div><PodscapeLineIcon name={game.icon}/></div><p className={styles.pinnedDescription}>{game.description}</p>{userId&&trackingAvailable?<p className={styles.pinnedDescription}>{completedByGame[game.key]||0} recorded completions</p>:null}<div className={styles.inlineLinks}><Link href={game.href}>Play {game.title} →</Link><button type="button" onClick={()=>toggleFavourite(game.key)}><PodscapeLineIcon name="heart"/> {favourites.includes(game.key)?"Saved":"Save game"}</button></div></section>:null;
  }
  return null;
 };
 const matchesWidget=(id:WidgetKey)=>widgetMatchesView(layout.visible.includes(id),libraryView)&&widgetMatchesSearch(widgetQuery,label(id),widgetGroup("fun-zone",id),widgetPurpose("fun-zone",id),ARCADE_GAMES.find(game=>id===`game:${game.key}`)?.description,ARCADE_GAMES.find(game=>id===`game:${game.key}`)?.category);
 const widgetMatchCount=(defaultOrder).filter(id=>matchesWidget(id)).length;

 return <div className={`${styles.portal} ${editing?homeEditStyles.homeCanvasEditing:""}`} data-workspace-root="fun-zone" onPointerMove={e=>{if(editing)moveDrag(e)}} onPointerUp={()=>{if(editing)stopDrag()}} onPointerCancel={()=>{if(editing)stopDrag()}}>
  <PortalShell title="Fun Zone" icon="gamepad" description="Games, puzzles and challenges." search={<div role="search" aria-label="Search games"><form className={shellStyles.searchField} onSubmit={e=>{e.preventDefault();if(gameQuery.trim())document.getElementById("portal-game-results")?.focus();else if(active.includes("categories")&&sizes.sizeFor("categories")==="large")document.getElementById("arcade-games")?.scrollIntoView({block:"start"});else setShortcutPanel("categories");}}><PodscapeLineIcon name="search"/><input type="search" aria-label="Find a game" placeholder="Find a game…" value={gameQuery} onChange={e=>setGameQuery(e.target.value)}/><button type="submit" aria-label="Show matching games"><PodscapeLineIcon name="arrow-right"/></button></form>{gameQuery.trim()?<div id="portal-game-results" tabIndex={-1} className={shellStyles.results} aria-live="polite">{ARCADE_GAMES.filter(game=>`${game.title} ${game.description}`.toLowerCase().includes(gameQuery.trim().toLowerCase())).map(game=><Link key={game.key} href={game.href}>{game.title} →</Link>)}{!ARCADE_GAMES.some(game=>`${game.title} ${game.description}`.toLowerCase().includes(gameQuery.trim().toLowerCase()))?<p>No matching games.</p>:null}</div>:null}</div>} shortcuts={<PortalShortcutDock portal="fun-zone" label="Fun Zone shortcuts" scope={scopeKey}
    defaults={["categories","favourites","rankings","exchange","picture","progress"]}
    features={[
     {id:"categories",label:"Categories",icon:"grid",...(active.includes("categories")&&sizes.sizeFor("categories")==="large"?{href:"#arcade-games"}:{onClick:()=>setShortcutPanel(value=>value==="categories"?null:"categories")})},
     {id:"favourites",label:"My games",icon:"bookmark",...(active.includes("favourites")&&sizes.sizeFor("favourites")==="large"?{href:"#arcade-favourites"}:{onClick:()=>setShortcutPanel(value=>value==="favourites"?null:"favourites")})},
     {id:"rankings",label:"Rankings",icon:"trophy",href:"/fun-zone/leaderboard"},
     {id:"exchange",label:"Pod Exchange",icon:"gamepad",href:"/fun-zone/pod-exchange"},
     {id:"picture",label:"Picture puzzles",icon:"grid",href:"/fun-zone/picture-puzzles"},
     {id:"progress",label:"My progress",icon:"achievement",href:"/account/progress"},
     {id:"market-rank",label:"Market rankings",icon:"trophy",href:"/fun-zone/pod-exchange/rankings"},
     {id:"podbound",label:"PodBound",icon:"podbound",href:"/podbound"},{id:"all-puzzles",label:"Puzzle library",icon:"grid",href:"/fun-zone/picture-puzzles",legacy:true},
     {id:"ledger",label:"Index",icon:"leaf",href:"/ledger"},
     ...ARCADE_GAMES.map(game=>({id:"game:"+game.key,label:game.title,icon:game.icon,href:game.href,legacy:game.key==="picture-puzzles"||game.key==="pod-exchange"}))
     ] satisfies PortalShortcut[]}/>}/>
   {shortcutPanel&&(!active.includes(shortcutPanel)||sizes.sizeFor(shortcutPanel)!=="large")?<div className={styles.shortcutContent} role="region" aria-label={shortcutPanel==="categories"?"Browse game categories":"Your saved games"}>
    <button type="button" className={styles.shortcutClose} onClick={()=>setShortcutPanel(null)} aria-label="Close shortcut details">Close <PodscapeLineIcon name="close"/></button>
    {renderWidget(shortcutPanel,"large")}
   </div>:null}
  {editing?<WorkspaceEditToolbar title="Arrange Fun Zone" description="Drag the handles or use arrows to reorder games and widgets." onAdd={()=>{finishCanvas();setWidgetQuery("");setLibraryView("all");setLibraryOpen(true)}} onReset={reset} onDone={finishCanvas}/>:null}
  <WidgetGrid>{active.map((id,i)=><WorkspaceEditBlock key={id} anchorId={id==="rankings"?"rankings-spotlight":id==="categories"?"arcade-games":id==="favourites"?"arcade-favourites":undefined} id={id} scope="fun-zone" size={sizes.sizeFor(id)} allowedSizes={sizes.supported(id)} onResize={size=>sizes.resize(id,size)} label={label(id)} index={i} count={active.length} editing={editing} dragging={dragging===id} required={false} onMove={move} onRemove={remove} begin={beginDrag} move={moveDrag} stop={stopDrag} onLongPress={()=>enterCanvas(id)}>{renderWidget(id)}</WorkspaceEditBlock>)}</WidgetGrid>
  {sizes.notice?<p role="status">{sizes.notice}</p>:null}
  {hydrated&&!editing?<div className={homeEditStyles.addWidgetFooter}><button type="button" className={homeEditStyles.addWidgetButton} onClick={()=>{setWidgetQuery("");setLibraryView("all");setLibraryOpen(true)}}><span aria-hidden="true">＋</span> Add Widget</button></div>:null}
  {libraryOpen?<div className={homeEditStyles.homeEditorOverlay} onPointerDown={event=>{if(event.target===event.currentTarget)setLibraryOpen(false)}}>
   <div className={`${homeEditStyles.widgetEditor} ${homeEditStyles.widgetLibrary}`} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="arcade-widget-title">
    <WidgetLibraryHeading eyebrow="YOUR ARCADE, YOUR WAY" titleId="arcade-widget-title" onDone={()=>setLibraryOpen(false)}/>
    <p>Choose what belongs in your arcade. Your arrangement stays saved on this device.</p>
    <WidgetLibrarySummary added={defaultOrder.filter(id=>layout.visible.includes(id)).length} total={defaultOrder.length} arrangeLabel="Arrange Fun Zone" onArrange={()=>{setLibraryOpen(false);enterCanvas()}}/>
    <WidgetLibraryFilter view={libraryView} onChange={setLibraryView} added={defaultOrder.filter(id=>layout.visible.includes(id)).length} total={defaultOrder.length} query={widgetQuery} onQueryChange={setWidgetQuery} matchCount={widgetMatchCount}/>
    {widgetMatchCount===0?<WidgetLibraryEmptyState view={libraryView} query={widgetQuery} onClear={()=>setWidgetQuery("")}/>:null}
          <div className={homeEditStyles.widgetLibraryGroups}>
     {portalWidgetGroups["fun-zone"].filter(group=>(["rankings","featured","categories","favourites","progress","exchange","surprise"] as CoreWidget[]).some(id=>widgetGroup("fun-zone",id)===group&&matchesWidget(id))).map(group=><section key={group}><h3>{group}</h3><div className={homeEditStyles.widgetGallery}>
      {(["rankings","featured","categories","favourites","progress","exchange","surprise"] as CoreWidget[]).filter(id=>widgetGroup("fun-zone",id)===group&&matchesWidget(id)).map(id=>{
       const added=layout.visible.includes(id);
       return <article className={homeEditStyles.widgetGalleryCard} key={id}>
        <div className={homeEditStyles.widgetPreview} aria-hidden="true">
         <span><PodscapeLineIcon name={icon(id)}/></span><div><strong>{label(id)}</strong><small>{id==="rankings"?"Top keepers & market leaders":id==="featured"?"Highlights & play now":id==="categories"?"Browse the game library":id==="favourites"?"Your saved games":id==="progress"?"EXP & milestones":id==="surprise"?"Shuffle and play a game":"Duck Bucks & market prices"}</small></div><i>Wide</i>
        </div>
        <div className={homeEditStyles.widgetGalleryCopy}><WidgetSizePicker label={label(id)} value={sizes.sizeFor(id)} options={sizes.supported(id)} onChange={size=>sizes.resize(id,size)}/><strong>{label(id)}</strong><p>{widgetPurpose("fun-zone",id)}</p>
         <button type="button" className={added?homeEditStyles.widgetRemove:homeEditStyles.widgetAdd} aria-pressed={added} onClick={()=>added?remove(id):add(id)}>{added?"Remove":"+ Add"}</button>
        </div>
       </article>;
      })}
     </div></section>)}
     {ARCADE_GAMES.some(game=>matchesWidget(`game:${game.key}` as WidgetKey))?<section><h3>Pin a game</h3><div className={homeEditStyles.widgetGallery}>
      {ARCADE_GAMES.filter(game=>matchesWidget(`game:${game.key}` as WidgetKey)).map(game=>{const id=`game:${game.key}` as WidgetKey;const added=layout.visible.includes(id);
       return <article key={id} className={homeEditStyles.widgetGalleryCard}>
        <div className={homeEditStyles.widgetPreview} aria-hidden="true"><span><PodscapeLineIcon name={game.icon}/></span><div><strong>{game.title}</strong><small>{game.category}</small></div><i>Compact</i></div>
        <div className={homeEditStyles.widgetGalleryCopy}><WidgetSizePicker label={game.title} value={sizes.sizeFor(id)} options={sizes.supported(id)} onChange={size=>sizes.resize(id,size)}/><strong>{game.title}</strong><p>{game.description}</p>
         <button type="button" className={added?homeEditStyles.widgetRemove:homeEditStyles.widgetAdd} aria-pressed={added} onClick={()=>added?remove(id):add(id)}>{added?"Remove":"+ Add"}</button>
        </div>
       </article>;
      })}
     </div></section>:null}
    </div>
    <div className={homeEditStyles.widgetLibraryFooter}><small>{active.length} blocks in your Fun Zone · Saved on this device</small><button type="button" onClick={reset}>Reset layout</button></div>
   </div>
  </div>:null}
 </div>;
}
