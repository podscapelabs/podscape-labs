"use client";

import {useSearchParams} from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LedgerSpeciesCard } from "./LedgerSpeciesCard";
import { CollectionSpeciesRow } from "./CollectionSpeciesRow";
import collectionStyles from "./CollectionRows.module.css";
import styles from "./LedgerLayout.module.css";
import spotlight from "@/app/ledger/discover.module.css";
import Link from "next/link";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {PortalShell} from "./PortalShell";
import shellStyles from "./PortalShell.module.css";
import {PortalShortcutDock} from "./PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "./PortalWidgetWorkspace";
import {DiscoveryWidget,SpeciesPhotoWidget} from "./InteractiveWidgets";
import {WidgetMetric,type WidgetSize} from "./WidgetGrid";
import {FirstActionEmptyState} from "./FirstActionEmptyState";
import {SpeciesRequestButton} from "./SpeciesRequestForm";
import {MemberPhotoGallery} from "./MemberPhotoGallery";
import {LEDGER_BROWSE_ORDER_KEY,LEDGER_EXPLORER_STATE_KEY,type LedgerExplorerSnapshot} from "@/lib/ledger-navigation";
import type { ColonyStatus } from "@/data/collection";
import type {ApprovedSpeciesPhoto} from "@/lib/approved-species-photos";
import { speciesDisplayName, speciesScientificName, speciesOrganismGroup, type SpeciesRecord } from "@/data/species";

type SortMode = "catalogue" | "common" | "scientific" | "recent";

export function LedgerExplorer({ records, collectedIds = [], wishlistIds = [], approvedPhotosById = {}, signedIn = false, mode = "catalogue", addedAtById = {}, collectionDetailsById = {}, featured, heroMode = false, userId = null }: {
  records: SpeciesRecord[];
  collectedIds?: string[];
  wishlistIds?: string[];
  approvedPhotosById?: Record<string,ApprovedSpeciesPhoto[]>;
  signedIn?: boolean;
  mode?: "catalogue" | "collection";
  addedAtById?: Record<string, string>;
  collectionDetailsById?: Record<string, { quantity: number; colonyStatus: ColonyStatus; binCount?: number }>;
  featured?: { slug: string; name: string; summary: string; image: string | null };
  heroMode?: boolean;
  userId?:string|null;
}) {
  const urlParams=useSearchParams();
  const requestedView=urlParams.get("view");
  const requestedSearch=urlParams.get("q");
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [requestLaunch,setRequestLaunch]=useState(0);
  const [photoLaunch,setPhotoLaunch]=useState(0);
  const [collectionOnly,setCollectionOnly]=useState(false);
  const [wishlistOnly,setWishlistOnly]=useState(false);
  const wished = useMemo(()=>new Set(wishlistIds),[wishlistIds]);
  const [genus, setGenus] = useState("all");
  const [organism,setOrganism]=useState<"all"|"isopod"|"springtail">("all");
  const [care, setCare] = useState("all");
  const [sort, setSort] = useState<SortMode>(mode === "collection" ? "recent" : "catalogue");
  const searchTerm = query.trim().toLocaleLowerCase();
  const restoredRef=useRef(mode!=="catalogue");
  const [scrollRestored,setScrollRestored]=useState(mode!=="catalogue");
  const pendingScrollRef=useRef<number|null>(null);
  const hydratedRef=useRef(false);
  const didRestoreRef=useRef(false);
  const [restorationReady,setRestorationReady]=useState(false);
  // Restore the exact catalogue view when returning from a species profile.
  useEffect(()=>{
    if(mode!=="catalogue"||didRestoreRef.current)return;
    didRestoreRef.current=true;
    const requestedQuery=new URLSearchParams(window.location.search).get("q");
    if(requestedView==="wishlist"||requestedView==="collection"){
      setCollectionOnly(signedIn&&requestedView==="collection");setWishlistOnly(signedIn&&requestedView==="wishlist");
      setQuery("");setGenus("all");setCare("all");setOrganism("all");pendingScrollRef.current=null;
      const url=new URL(window.location.href);url.searchParams.delete("view");window.history.replaceState(null,"",url.pathname+url.search+url.hash);
    }else if(requestedQuery!==null){
      setQuery(requestedQuery.slice(0,120));
      setCollectionOnly(false);setWishlistOnly(false);
      setGenus("all");setCare("all");setOrganism("all");
      pendingScrollRef.current=null;
    }else try{
      const raw=sessionStorage.getItem(LEDGER_EXPLORER_STATE_KEY);
      if(raw){
        const saved=JSON.parse(raw) as Partial<LedgerExplorerSnapshot>;
        if(typeof saved.query==="string")setQuery(saved.query);
        if(typeof saved.collectionOnly==="boolean"&&signedIn)setCollectionOnly(saved.collectionOnly);
        if(saved.wishlistOnly&&signedIn){setCollectionOnly(false);setWishlistOnly(true);}
        if(saved.organism==="isopod"||saved.organism==="springtail"||saved.organism==="all")setOrganism(saved.organism);
        if(typeof saved.genus==="string"&&(saved.genus==="all"||records.some(item=>item.genus===saved.genus)))setGenus(saved.genus);
        if(typeof saved.care==="string"&&(saved.care==="all"||records.some(item=>item.careLevel===saved.care)))setCare(saved.care);
        if(["catalogue","common","scientific"].includes(saved.sort||""))setSort(saved.sort as SortMode);
        if(typeof saved.filtersOpen==="boolean")setFiltersOpen(saved.filtersOpen);
        if(typeof saved.scrollY==="number"&&Number.isFinite(saved.scrollY))pendingScrollRef.current=Math.max(0,saved.scrollY);
      }
    }catch{}
    hydratedRef.current=true;
    setRestorationReady(true);
    // Preserve the scroll position until the restored filters have rendered.
    if(pendingScrollRef.current===null){restoredRef.current=true;setScrollRestored(true);}
  },[mode,records,requestedView,signedIn]);
  useEffect(()=>{if(mode==="catalogue"&&signedIn&&(requestedView==="wishlist"||requestedView==="collection")){setCollectionOnly(requestedView==="collection");setWishlistOnly(requestedView==="wishlist");setQuery("");setGenus("all");setCare("all");setOrganism("all");}},[requestedView,mode,signedIn]);
  useEffect(()=>{if(mode==="catalogue"&&requestedSearch!==null&&!requestedView){setQuery(requestedSearch.slice(0,120));setCollectionOnly(false);setWishlistOnly(false);setGenus("all");setCare("all");setOrganism("all");}},[requestedSearch,requestedView,mode]);
  const genera = useMemo(() => [...new Set(records.map((record) => record.genus).filter(Boolean))].sort(), [records]);
  const careLevels = useMemo(() => [...new Set(records.map((record) => record.careLevel).filter(Boolean))].sort(), [records]);
  const saved = useMemo(() => new Set(collectedIds), [collectedIds]);

  const results = useMemo(() => records
    .filter((record) => {
      if(mode==="catalogue" && collectionOnly && !saved.has(record.id))return false;
      if(mode==="catalogue" && wishlistOnly && (!wished.has(record.id)||saved.has(record.id)))return false;
      const haystack = `${speciesDisplayName(record)} ${speciesScientificName(record)} ${record.genus} ${record.species} ${record.morph} ${record.catalogueNumber} ${record.tags.join(" ")}`.toLowerCase();
      return (organism === "all" || speciesOrganismGroup(record)===organism)
        && (genus === "all" || record.genus === genus)
        && (care === "all" || record.careLevel === care)
        && (!searchTerm || haystack.includes(searchTerm));
    })
    .sort((a, b) => {
      if (sort === "recent") return Date.parse(addedAtById[b.id] || "") - Date.parse(addedAtById[a.id] || "");
      if (sort === "common") return speciesDisplayName(a).localeCompare(speciesDisplayName(b));
      if (sort === "scientific") return speciesScientificName(a).localeCompare(speciesScientificName(b));
      return a.catalogueNumber.localeCompare(b.catalogueNumber,"en",{numeric:true,sensitivity:"base"});
    }), [addedAtById, care, collectionOnly, wishlistOnly, wished, genus, mode, organism, records, saved, searchTerm, sort]);

  const saveBrowseContext=()=>{
    if(mode!=="catalogue")return;
    try{
      const snapshot:LedgerExplorerSnapshot={query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,scrollY:window.scrollY};
      sessionStorage.setItem(LEDGER_EXPLORER_STATE_KEY,JSON.stringify(snapshot));
      sessionStorage.setItem(LEDGER_BROWSE_ORDER_KEY,JSON.stringify({slugs:results.map(item=>item.slug)}));
    }catch{}
  };
  useEffect(()=>{
    if(mode!=="catalogue"||!restorationReady||!scrollRestored)return;
    let pendingFrame:number|null=null;
    const save=()=>{
      try{sessionStorage.setItem(LEDGER_EXPLORER_STATE_KEY,JSON.stringify({query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,scrollY:window.scrollY} satisfies LedgerExplorerSnapshot));}catch{}
    };
    const queueSave=()=>{
      if(pendingFrame!==null)return;
      pendingFrame=requestAnimationFrame(()=>{pendingFrame=null;save()});
    };
    window.addEventListener("scroll",queueSave,{passive:true});
    window.addEventListener("pagehide",save);
    save();
    return ()=>{
      window.removeEventListener("scroll",queueSave);
      window.removeEventListener("pagehide",save);
      if(pendingFrame!==null)cancelAnimationFrame(pendingFrame);
    };
  },[mode,query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,restorationReady,scrollRestored]);
  useEffect(()=>{
    if(mode!=="catalogue"||!restorationReady||restoredRef.current)return;
    let second=0;
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>{
      window.scrollTo({top:pendingScrollRef.current||0,behavior:"instant"});
      pendingScrollRef.current=null;
      restoredRef.current=true;
      setScrollRestored(true);
    })});
    return ()=>{cancelAnimationFrame(first);cancelAnimationFrame(second)};
  },[mode,query,results.length,restorationReady]);
  function clear() {
    const url=new URL(window.location.href);if(url.searchParams.has("q")){url.searchParams.delete("q");window.history.replaceState(null,"",url.pathname+url.search+url.hash)}
    setQuery("");
    setFiltersOpen(false);
    setGenus("all");
    setOrganism("all");
    setCare("all");
    setSort(mode === "collection" ? "recent" : "catalogue");
  }

  const filtersActive = Boolean(query || organism !== "all" || genus !== "all" || care !== "all" || sort !== (mode === "collection" ? "recent" : "catalogue"));

  function selectCatalogueView(view:"all"|"collection"|"wishlist",scroll=false){
    clear();setCollectionOnly(view==="collection");setWishlistOnly(view==="wishlist");
    const url=new URL(window.location.href);url.searchParams.delete("q");url.searchParams.delete("view");
    window.history.replaceState(null,"",url.pathname+url.search+url.hash);
    if(scroll)document.getElementById("ledger-directory")?.scrollIntoView({block:"start"});
  }
  const catalogueToolbar = <div className={styles.catalogueControls}>{mode==="catalogue"&&signedIn?<div className={styles.catalogueViews} role="group" aria-label="Species collection view">{([{id:"all",label:"Discover",icon:"leaf"},{id:"collection",label:"Collection",icon:"bookmark"},{id:"wishlist",label:"Wishlist",icon:"heart"}] as const).map(view=><button key={view.id} type="button" aria-pressed={view.id==="wishlist"?wishlistOnly:view.id==="collection"?collectionOnly:!wishlistOnly&&!collectionOnly} onClick={()=>selectCatalogueView(view.id)}><PodscapeLineIcon name={view.icon}/><span>{view.label}</span></button>)}</div>:null}<div className={spotlight.catalogueToolbar}>
       <div className={spotlight.organismTabs} role="group" aria-label="Browse organisms">
         {([["all","All organisms"],["isopod","Isopods"],["springtail","Springtails"]] as const).map(([key,label])=><button key={key} type="button" aria-pressed={organism===key} onClick={()=>{setOrganism(key);setGenus("all")}}>{label}</button>)}
       </div>
       {mode==="catalogue"?<button type="button" className={spotlight.catalogueFilterButton} aria-expanded={filtersOpen} aria-controls="ledger-filter-options" onClick={()=>setFiltersOpen(value=>!value)}><PodscapeLineIcon name="filter"/><span>Filter</span>{organism!=="all"||genus!=="all"||care!=="all"||sort!=="catalogue"?<span className={spotlight.filterCount} aria-label="Filters active"/>:null}</button>:null}
     </div></div>;
  const filterOptions = <div id={mode === "catalogue" ? "ledger-filter-options" : undefined} className={`${styles.filterRow} ${mode === "catalogue" ? spotlight.collapsibleFilters : ""}`} hidden={mode === "catalogue" && !filtersOpen}>
        <label className={styles.filterPill} data-active={genus !== "all"}>
          <select className={styles.filterSelect} aria-label="Filter by genus" value={genus} onChange={(event) => setGenus(event.target.value)}>
            <option value="all">Genus</option>{genera.map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
        </label>
        <label className={styles.filterPill} data-active={care !== "all"}>
          <select className={styles.filterSelect} aria-label="Filter by care level" value={care} onChange={(event) => setCare(event.target.value)}>
            <option value="all">Care level</option>{careLevels.map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
        </label>
        <label className={styles.filterPill} data-active={sort !== (mode === "collection" ? "recent" : "catalogue")}>
          <select className={styles.filterSelect} aria-label="Sort species" value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
            {mode === "collection" ? <option value="recent">Sort: Recent</option> : null}
            <option value="catalogue">Sort: Number</option>
            <option value="common">Sort: Name</option>
            <option value="scientific">Sort: Scientific</option>
          </select>
        </label>
      </div>;

  return <>
    {heroMode && mode === "catalogue" ? <div className={spotlight.shortcutStrip}><PortalShell title="Index" icon="leaf" description="Discover species, care and your collection." search={<><form className={shellStyles.searchField} role="search" aria-label="Search the Index" onSubmit={e=>{e.preventDefault();document.getElementById("ledger-directory")?.scrollIntoView({block:"start"});}}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/></svg>
          <input id="ledger-hero-search" type="search" aria-label="Search Index species" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search species…" autoComplete="off"/>
          {query ? <button type="button" onClick={()=>{setQuery("");const url=new URL(window.location.href);url.searchParams.delete("q");window.history.replaceState(null,"",url.pathname+url.search+url.hash)}} aria-label="Clear species search">×</button> : null}<button type="submit" aria-label="Show matching species"><PodscapeLineIcon name="arrow-right"/></button>
        </form>
          </>} shortcuts={<PortalShortcutDock portal="leaf-ledger" label="Index shortcuts"
          defaults={["discover","collection","colonies","guide","request","add-photo"]}
          features={[
           {id:"discover",label:"Discover",icon:"leaf",onClick:()=>selectCatalogueView("all",true)},
           {id:"collection",label:"My Collection",icon:"bookmark",...(signedIn?{onClick:()=>selectCatalogueView("collection",true)}:{href:"/account/login"})},
           {id:"wishlist",label:"Wishlist",icon:"heart",...(signedIn?{onClick:()=>selectCatalogueView("wishlist",true)}:{href:"/account/login"})},
           {id:"colonies",label:"My Colonies",icon:"jar",href:signedIn?"/keeper/collection":"/account/login"},
           {id:"guide",label:"Care Guides",icon:"book",href:"/field-guide"},
           {id:"request",label:"Request Species",icon:"note",...(signedIn?{onClick:()=>setRequestLaunch(value=>value+1)}:{href:"/account/login"})},
           {id:"games",label:"Fun Zone",icon:"gamepad",href:"/fun-zone"},
            {id:"add-photo",label:"Add Photo",icon:"camera",...(signedIn?{onClick:()=>setPhotoLaunch(value=>value+1)}:{href:"/account/login"})},
            {id:"isopods",label:"Isopods",icon:"leaf",onClick:()=>{setOrganism("isopod");setGenus("all");document.getElementById("ledger-directory")?.scrollIntoView({behavior:"smooth"})}},
            {id:"springtails",label:"Springtails",icon:"leaf",onClick:()=>{setOrganism("springtail");setGenus("all");document.getElementById("ledger-directory")?.scrollIntoView({behavior:"smooth"})}},
            {id:"search",label:"Search species",icon:"search",onClick:()=>{const field=document.getElementById("ledger-hero-search") as HTMLInputElement|null;field?.scrollIntoView({behavior:"smooth",block:"center"});field?.focus({preventScroll:true});}},
            {id:"manager",label:"Manager",icon:"manager",href:signedIn?"/keeper":"/account/login"},
            {id:"collections",label:"Saved Species",icon:"bookmark",legacy:true,...(signedIn?{onClick:()=>selectCatalogueView("collection",true)}:{href:"/account/login"})},
            {id:"progress",label:"My Progress",icon:"achievement",href:signedIn?"/account/progress":"/account/login"}
          ]}/>}/></div> : null}
    {heroMode&&mode==="catalogue"&&!collectionOnly&&!wishlistOnly&&!filtersActive?<div className={spotlight.shortcutStrip}><PortalWidgetWorkspace portal="index" title="Index" scope={userId||"guest"} defaults={[]} widgets={[
    {id:"photoShowcase",title:"Species Photo Showcase",icon:"camera",render:size=><SpeciesPhotoWidget size={size} photos={records.flatMap(r=>r.image?[{id:r.id,title:speciesDisplayName(r),image:r.image,href:"/ledger/"+r.slug}]:[])}/>},
    {id:"discover",title:"Discover a Species",icon:"leaf",render:size=><DiscoveryWidget title="Discover a Species" icon="leaf" size={size} choices={records.filter(r=>!saved.has(r.id)).map(r=>({id:r.id,title:speciesDisplayName(r),href:"/ledger/"+r.slug,group:speciesOrganismGroup(r)==="springtail"?"Springtails":"Isopods",detail:speciesScientificName(r)}))} action="View"/>},
    {id:"catalogue",title:"Catalogue Overview",icon:"leaf",render:size=><WidgetMetric title="Catalogue Overview" icon="leaf" metrics={[{label:"Published profiles",value:records.length},...(size!=="small"?[{label:"Isopods",value:records.filter(r=>speciesOrganismGroup(r)==="isopod").length},{label:"Springtails",value:records.filter(r=>speciesOrganismGroup(r)==="springtail").length}]:[]),...(size==="large"?[{label:"With photos",value:records.filter(r=>!!r.image).length}]:[])]} onAction={()=>document.getElementById("ledger-directory")?.scrollIntoView({block:"start"})} action="Browse"/>},
    {id:"collection",title:"My Collection",icon:"bookmark",render:size=><WidgetMetric title="My Collection" icon="bookmark" metrics={[{label:"Collected profiles",value:signedIn?records.filter(r=>saved.has(r.id)).length:"—"},...(size!=="small"?[{label:"Isopods",value:signedIn?records.filter(r=>saved.has(r.id)&&speciesOrganismGroup(r)==="isopod").length:"—"},{label:"Springtails",value:signedIn?records.filter(r=>saved.has(r.id)&&speciesOrganismGroup(r)==="springtail").length:"—"}]:[]),...(size==="large"?[{label:"Catalogue coverage",value:signedIn&&records.length?Math.round(100*records.filter(r=>saved.has(r.id)).length/records.length)+"%":"—"}]:[])]} {...(signedIn?{onAction:()=>selectCatalogueView("collection",true)}:{href:"/account/login"})} action={signedIn?"Collection":"Sign in"}/>},
    {id:"wishlist",title:"Wishlist",icon:"heart",render:size=><WidgetMetric title="Wishlist" icon="heart" metrics={[{label:"Saved profiles",value:signedIn?records.filter(r=>wished.has(r.id)&&!saved.has(r.id)).length:"—"},...(size!=="small"?[{label:"Isopods",value:signedIn?records.filter(r=>wished.has(r.id)&&!saved.has(r.id)&&speciesOrganismGroup(r)==="isopod").length:"—"},{label:"Springtails",value:signedIn?records.filter(r=>wished.has(r.id)&&!saved.has(r.id)&&speciesOrganismGroup(r)==="springtail").length:"—"}]:[]),...(size==="large"?[{label:"With photos",value:signedIn?records.filter(r=>wished.has(r.id)&&!saved.has(r.id)&&!!r.image).length:"—"}]:[])]} {...(signedIn?{onAction:()=>selectCatalogueView("wishlist",true)}:{href:"/account/login"})} action={signedIn?"Wishlist":"Sign in"}/>},
    ...(featured?[{id:"featured",title:"Featured Species",icon:"leaf" as const,render:(size:WidgetSize)=>size==="medium"?<WidgetMetric title="Featured Species" icon="leaf" metrics={[{label:"Featured profile",value:featured.name}]} href={"/ledger/"+featured.slug} action="View species"/>:<aside className={spotlight.feature}>{featured.image?<img className={spotlight.featurePhoto} src={featured.image} alt="" loading="lazy"/>:null}<div className={spotlight.featureCopy}><h2>{featured.name}</h2><p>{featured.summary}</p><Link href={"/ledger/"+featured.slug}>View species →</Link></div></aside>}]:[])
    ] satisfies PortalGridWidget[]}/></div>:null}
    {heroMode&&mode==="catalogue"?<div className={spotlight.shortcutStrip}>{catalogueToolbar}<div className={`v2-filter-bar ${styles.filterBar}`}>{filterOptions}</div></div>:null}
    {heroMode&&mode==="catalogue"&&signedIn?<SpeciesRequestButton launchSignal={requestLaunch} onLaunchConsumed={()=>setRequestLaunch(0)} hideTrigger/>:null}
     {heroMode&&mode==="catalogue"&&signedIn?<div><MemberPhotoGallery launcherOnly compact species={records.map(record=>({id:record.id,name:speciesDisplayName(record),scientific:speciesScientificName(record)}))} launchSignal={photoLaunch}/></div>:null}
    <div className={heroMode && mode === "catalogue" ? spotlight.content : undefined}>
    <div className={heroMode && mode === "catalogue" ? "v2-container" : undefined} id={heroMode && mode === "catalogue" ? "ledger-directory" : undefined}>
    <section className="v2-ledger-explorer" aria-labelledby="ledger-directory-title">
     {!(heroMode && mode==="catalogue")?catalogueToolbar:null}
    <div className={`v2-filter-bar ${styles.filterBar}`} role="search" aria-label={mode === "collection" ? "Search and filter your collection" : "Search and filter the species catalogue"}>
      {!(heroMode && mode === "catalogue") ? <div className={styles.searchField}>
        <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.5" /><path d="m16 16 5 5" />
        </svg>
        <input id={mode === "catalogue" ? "ledger-directory-search" : undefined} className={styles.searchInput} aria-label={mode === "collection" ? "Search your collection" : "Search species"} value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder={mode === "collection" ? "Search your collection…" : "Search species…"} />
        {mode === "catalogue" ? <button className={spotlight.filterToggle} type="button" aria-label={filtersOpen?"Hide species filters":"Show species filters"} aria-expanded={filtersOpen} aria-controls="ledger-filter-options" onClick={() => setFiltersOpen(value => !value)}>
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--surface)"/><circle cx="16" cy="17" r="2.5" fill="var(--surface)"/></svg>
          {organism !== "all" || genus !== "all" || care !== "all" || sort !== "catalogue" ? <span className={spotlight.filterDot} /> : null}
        </button> : null}
      </div> : null}
      {!(heroMode && mode==="catalogue")?filterOptions:null}
    </div>
    <div className={`v2-results-meta ${styles.resultMeta}`}>
      <span id="ledger-directory-title" role="status" aria-live="polite" aria-atomic="true">{mode==="catalogue"&&collectionOnly?"My Collection · ":wishlistOnly?"Wishlist · ":""}{results.length} {results.length === 1 ? "record" : "records"}</span>
      <div className={styles.metaActions}>
        {mode==="catalogue"&&signedIn&&!heroMode?<SpeciesRequestButton/>:null}
        
        {filtersActive ? <button type="button" onClick={clear}>Clear filters</button> : null}
        {mode === "catalogue" ? <details className={styles.legend}>
          <summary>Collection status</summary>
          <div className={styles.legendPanel}>
            <strong>Collection indicators</strong>
            <p>Plus — Not collected</p>
            <p>Green check — In your collection</p>
            <p>Amber star — On your wishlist</p>
          </div>
        </details> : null}
      </div>
    </div>
    {results.length ? (mode === "collection"
      ? <div className={collectionStyles.grid}>{results.map((record) => <CollectionSpeciesRow record={record} details={collectionDetailsById[record.id]} key={record.id} />)}</div>
      : <div className="v2-species-grid" onClickCapture={event=>{if((event.target as HTMLElement).closest("a[href^=\"/ledger/\"]"))saveBrowseContext()}}>{results.map((record, index) => <LedgerSpeciesCard record={record} key={record.id} nativeNavigation={mode==="catalogue"} approvedPhotos={approvedPhotosById[record.id]||[]} showCollectionAction collected={saved.has(record.id)} wished={wished.has(record.id)} signedIn={signedIn} collectionDetails={collectionDetailsById[record.id]} />).flatMap((card, index) => {
        const insertSpotlight = !heroMode && index === 3 && !!featured && !filtersActive && !collectionOnly && !wishlistOnly;
        return insertSpotlight ? [card, <aside key="species-spotlight" className={spotlight.feature} aria-label="Featured species">
          {featured!.image ? <img className={spotlight.featurePhoto} src={featured!.image} alt="" loading="lazy" decoding="async" /> : <span className={spotlight.featureFallback} aria-hidden="true"><PodscapeLineIcon name="leaf"/></span>}
          <div className={spotlight.featureCopy}><small>Featured species</small><h2>{featured!.name}</h2><p>{featured!.summary || "Explore this species in the Index."}</p><a href={`/ledger/${featured!.slug}`}>View species →</a></div>
        </aside>] : [card];
      })}{!heroMode && results.length < 4 && featured && !filtersActive && !collectionOnly && !wishlistOnly ? <aside className={spotlight.feature} aria-label="Featured species">
        {featured.image ? <img className={spotlight.featurePhoto} src={featured.image} alt="" loading="lazy" decoding="async" /> : null}
        <div className={spotlight.featureCopy}><small>Featured species</small><h2>{featured.name}</h2><p>{featured.summary || "Explore this species in the Index."}</p><a href={`/ledger/${featured.slug}`}>View species →</a></div>
      </aside> : null}</div>
    ) : (mode==="catalogue"&&wishlistOnly&&!filtersActive?<div className="v2-empty-state"><h2>No wishlist matches.</h2><p>Tap the status badge on a species and select Wishlist.</p><button type="button" onClick={()=>selectCatalogueView("all")}>Explore Index</button></div>:mode==="catalogue"&&collectionOnly&&!filtersActive?<div className="v2-empty-state"><PodscapeLineIcon name="bookmark"/><h2>No collected species yet.</h2><p>Add a species from the Index to see it here. Your collection is separate from your managed bins.</p><button type="button" onClick={()=>selectCatalogueView("all")}>Discover species</button></div>:mode==="collection"&&!filtersActive&&records.length===0?<FirstActionEmptyState icon="leaf" eyebrow="INDEX" title="Start your species collection." description="Discover a species and add it to your collection to see it here. Your saved species will stay connected to their care profiles." primary={{href:"/ledger",label:"Explore the Index"}} secondary={{href:"/keeper/collection",label:"My colonies"}}/>:<div className="v2-empty-state"><PodscapeLineIcon name="search"/><h2>{organism==="springtail"&&!query&&genus==="all"&&care==="all"?"Springtail profiles are being curated.":"No species match these filters."}</h2><p>{organism==="springtail"&&!query&&genus==="all"&&care==="all"?"Collembola records will appear here as they are reviewed and published.":"Try a different name, genus, or care level."}</p><button type="button" onClick={clear}>Reset filters</button></div>)}
  </section></div></div></>;
}
