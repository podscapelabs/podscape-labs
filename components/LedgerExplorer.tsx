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
import {rankIdentification,type IdentificationObservation} from "@/lib/species-identification-match";
import {applicableIdentificationFields,type IdentificationGroup} from "@/lib/species-identification";
import identifyStyles from "./IdentifySpecies.module.css";
import {PortalShell} from "./PortalShell";
import shellStyles from "./PortalShell.module.css";
import {PortalShortcutDock} from "./PortalShortcutDock";
import {FirstActionEmptyState} from "./FirstActionEmptyState";
import {SpeciesRequestButton} from "./SpeciesRequestForm";
import {MemberPhotoGallery} from "./MemberPhotoGallery";
import {LEDGER_BROWSE_ORDER_KEY,LEDGER_EXPLORER_STATE_KEY,type LedgerExplorerSnapshot} from "@/lib/ledger-navigation";
import type { ColonyStatus } from "@/data/collection";
import type {ApprovedSpeciesPhoto} from "@/lib/approved-species-photos";
import { speciesDisplayName, speciesScientificName, speciesOrganismGroup, verifiedSpeciesGroup, type SpeciesRecord } from "@/data/species";

type SortMode = "catalogue" | "common" | "scientific" | "recent";
const EMPTY_IDS: string[] = [];
const EMPTY_SPECIES_PHOTOS: ApprovedSpeciesPhoto[] = [];
const EMPTY_PHOTOS: Record<string,ApprovedSpeciesPhoto[]> = {};
const EMPTY_ADDED_AT: Record<string,string> = {};
const EMPTY_COLLECTION_DETAILS: Record<string,{quantity:number;colonyStatus:ColonyStatus;binCount?:number}> = {};

export function LedgerExplorer({ records, collectedIds = EMPTY_IDS, wishlistIds = EMPTY_IDS, approvedPhotosById = EMPTY_PHOTOS, signedIn = false, mode = "catalogue", addedAtById = EMPTY_ADDED_AT, collectionDetailsById = EMPTY_COLLECTION_DETAILS, featured, heroMode = false, userId = null }: {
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
  const [identifyOpen,setIdentifyOpen]=useState(false);
  const [identifyText,setIdentifyText]=useState("");
  const [identifyGroup,setIdentifyGroup]=useState<IdentificationGroup>("isopod");
  const [identifyTraits,setIdentifyTraits]=useState<IdentificationObservation>({});
  const [identifyApplied,setIdentifyApplied]=useState<{group:IdentificationGroup;traits:IdentificationObservation}|null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [requestLaunch,setRequestLaunch]=useState(0);
  const [photoLaunch,setPhotoLaunch]=useState(0);
  const [collectionOnly,setCollectionOnly]=useState(false);
  const [wishlistOnly,setWishlistOnly]=useState(false);
  const wished = useMemo(()=>new Set(wishlistIds),[wishlistIds]);
  const [parent,setParent]=useState("all");
  const parentGroups=useMemo(()=>{const counts=new Map<string,number>();for(const record of records){const key=verifiedSpeciesGroup(record);if(key)counts.set(key,(counts.get(key)||0)+1)}return [...counts].filter(([,count])=>count>1).sort(([a],[b])=>a.localeCompare(b))},[records]);
  const [genus, setGenus] = useState("all");
  const [organism,setOrganism]=useState<"all"|"isopod"|"springtail">("all");
  const [care, setCare] = useState("all");
  const [sort, setSort] = useState<SortMode>(mode === "collection" ? "recent" : "catalogue");
  const searchTerm = query.trim().toLocaleLowerCase();
  const restoredRef=useRef(mode!=="catalogue");
  const [visibleLimit,setVisibleLimit]=useState(36);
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
        if(typeof saved.scrollY==="number"&&Number.isFinite(saved.scrollY)){pendingScrollRef.current=Math.max(0,saved.scrollY);if(saved.scrollY>0)setVisibleLimit(Math.min(records.length,Math.max(36,typeof saved.visibleLimit==="number"&&Number.isFinite(saved.visibleLimit)?Math.ceil(saved.visibleLimit/36)*36:36)));}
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
  const [collectionChanges,setCollectionChanges]=useState<Record<string,boolean>>({});
  useEffect(()=>{
    const onChange=(event:Event)=>{
      const detail=(event as CustomEvent<{speciesId:string;collected:boolean}>).detail;
      if(detail&&typeof detail.speciesId==="string"&&typeof detail.collected==="boolean")setCollectionChanges(previous=>({...previous,[detail.speciesId]:detail.collected}));
    };
    window.addEventListener("podscape:collection-changed",onChange);
    return ()=>window.removeEventListener("podscape:collection-changed",onChange);
  },[]);
  useEffect(()=>{setCollectionChanges(previous=>{
    const next={...previous};let changed=false;
    for(const [id,value] of Object.entries(previous)){if(collectedIds.includes(id)===value){delete next[id];changed=true}}
    return changed?next:previous;
  })},[collectedIds,collectionChanges]);
  const saved = useMemo(() => {
    const ids=new Set(collectedIds);
    for(const [id,value] of Object.entries(collectionChanges)){if(value)ids.add(id);else ids.delete(id)}
    return ids;
  }, [collectedIds,collectionChanges]);

  const browseResults = useMemo(() => records
    .filter((record) => {
      if(mode==="catalogue" && collectionOnly && !saved.has(record.id))return false;
      if(mode==="catalogue" && wishlistOnly && (!wished.has(record.id)||saved.has(record.id)))return false;
      const haystack = !searchTerm ? "" : `${speciesDisplayName(record)} ${speciesScientificName(record)} ${record.genus} ${record.species} ${record.morph} ${record.catalogueNumber} ${record.tags.join(" ")}`.toLowerCase();
      return (parent==="all"||verifiedSpeciesGroup(record)===parent) && (organism === "all" || speciesOrganismGroup(record)===organism)
        && (genus === "all" || record.genus === genus)
        && (care === "all" || record.careLevel === care)
        && (!searchTerm || haystack.includes(searchTerm));
    })
    .sort((a, b) => {
      if (sort === "recent") return Date.parse(addedAtById[b.id] || "") - Date.parse(addedAtById[a.id] || "");
      if (sort === "common") return speciesDisplayName(a).localeCompare(speciesDisplayName(b));
      if (sort === "scientific") return speciesScientificName(a).localeCompare(speciesScientificName(b));
      return a.catalogueNumber.localeCompare(b.catalogueNumber,"en",{numeric:true,sensitivity:"base"});
    }), [addedAtById, care, collectionOnly, wishlistOnly, wished, genus, mode, organism, records, saved, searchTerm, sort,parent]);

  const results=useMemo(()=>identifyApplied?rankIdentification(records,identifyApplied.group,identifyApplied.traits).map(item=>item.record):browseResults,[identifyApplied,records,browseResults]);
  const visibleResults=useMemo(()=>heroMode&&mode==="catalogue"?results.slice(0,visibleLimit):results,[heroMode,mode,results,visibleLimit]);
  const gallerySpecies=useMemo(()=>heroMode&&mode==="catalogue"&&signedIn?records.map(record=>({id:record.id,name:speciesDisplayName(record),scientific:speciesScientificName(record)})):[],[heroMode,mode,signedIn,records]);
  useEffect(()=>{if(!restorationReady||!scrollRestored)return;setVisibleLimit(limit=>Math.max(36,Math.min(limit,results.length)))},[results.length,restorationReady,scrollRestored]);
  const saveBrowseContext=()=>{
    if(mode!=="catalogue")return;
    try{
      const snapshot:LedgerExplorerSnapshot={query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,scrollY:window.scrollY,visibleLimit};
      sessionStorage.setItem(LEDGER_EXPLORER_STATE_KEY,JSON.stringify(snapshot));
      sessionStorage.setItem(LEDGER_BROWSE_ORDER_KEY,JSON.stringify({slugs:results.map(item=>item.slug)}));
    }catch{}
  };
  useEffect(()=>{
    if(mode!=="catalogue"||!restorationReady||!scrollRestored)return;
    let pendingFrame:ReturnType<typeof setTimeout>|null=null;
    const save=()=>{
      try{sessionStorage.setItem(LEDGER_EXPLORER_STATE_KEY,JSON.stringify({query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,scrollY:window.scrollY,visibleLimit} satisfies LedgerExplorerSnapshot));}catch{}
    };
    const queueSave=()=>{
      if(pendingFrame!==null)return;
      pendingFrame=setTimeout(()=>{pendingFrame=null;save()},200);
    };
    window.addEventListener("scroll",queueSave,{passive:true});
    window.addEventListener("pagehide",save);
    save();
    return ()=>{
      window.removeEventListener("scroll",queueSave);
      window.removeEventListener("pagehide",save);
      if(pendingFrame!==null){clearTimeout(pendingFrame);save();}
    };
  },[mode,query,genus,care,sort,organism,filtersOpen,collectionOnly,wishlistOnly,restorationReady,scrollRestored,visibleLimit]);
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
    setParent("all");
    setFiltersOpen(false);
    setGenus("all");
    setOrganism("all");
    setCare("all");
    setSort(mode === "collection" ? "recent" : "catalogue");
  }

  const filtersActive = Boolean(query || parent!=="all" || organism !== "all" || genus !== "all" || care !== "all" || sort !== (mode === "collection" ? "recent" : "catalogue"));

  function selectCatalogueView(view:"all"|"collection"|"wishlist",scroll=false){
    setIdentifyApplied(null);setIdentifyOpen(false);
    clear();setVisibleLimit(36);setCollectionOnly(view==="collection");setWishlistOnly(view==="wishlist");
    const url=new URL(window.location.href);url.searchParams.delete("q");url.searchParams.delete("view");
    window.history.replaceState(null,"",url.pathname+url.search+url.hash);
    if(scroll)document.getElementById("ledger-directory")?.scrollIntoView({block:"start"});
  }
  const catalogueToolbar = <div className={styles.catalogueControls}>{mode==="catalogue"&&signedIn&&!heroMode?<div className={styles.catalogueViews} role="group" aria-label="Species collection view">{([{id:"all",label:"Discover",icon:"leaf"},{id:"collection",label:"Collection",icon:"bookmark"},{id:"wishlist",label:"Wishlist",icon:"heart"}] as const).map(view=><button key={view.id} type="button" aria-pressed={view.id==="wishlist"?wishlistOnly:view.id==="collection"?collectionOnly:!wishlistOnly&&!collectionOnly} onClick={()=>selectCatalogueView(view.id)}><PodscapeLineIcon name={view.icon}/><span>{view.label}</span></button>)}</div>:null}<div className={spotlight.catalogueToolbar}>
       <div className={spotlight.organismTabs} role="group" aria-label="Browse organisms">
         {([["all","All organisms"],["isopod","Isopods"],["springtail","Springtails"]] as const).map(([key,label])=><button key={key} type="button" aria-pressed={organism===key} onClick={()=>{setOrganism(key);setGenus("all");setParent("all")}}>{label}</button>)}
       </div>
       {mode==="catalogue"?<button type="button" className={spotlight.catalogueFilterButton} aria-expanded={filtersOpen} aria-controls="ledger-filter-options" onClick={()=>setFiltersOpen(value=>!value)}><PodscapeLineIcon name="filter"/><span>Filter</span>{organism!=="all"||genus!=="all"||care!=="all"||sort!=="catalogue"?<span className={spotlight.filterCount} aria-label="Filters active"/>:null}</button>:null}
     </div></div>;
  const filterOptions = <div id={mode === "catalogue" ? "ledger-filter-options" : undefined} className={`${styles.filterRow} ${mode === "catalogue" ? spotlight.collapsibleFilters : ""}`} hidden={mode === "catalogue" && !filtersOpen}>
        {heroMode&&mode==="catalogue"&&signedIn?<label className={styles.filterPill}><select className={styles.filterSelect} aria-label="Species collection view" value={wishlistOnly?"wishlist":collectionOnly?"collection":"all"} onChange={event=>{setCollectionOnly(event.target.value==="collection");setWishlistOnly(event.target.value==="wishlist");setVisibleLimit(36)}}><option value="all">Discover</option><option value="collection">My Collection</option><option value="wishlist">Wishlist</option></select></label>:null}
        <label className={styles.filterPill} data-active={genus !== "all"}>
          <select className={styles.filterSelect} aria-label="Filter by genus" value={genus} onChange={(event) => setGenus(event.target.value)}>
            <option value="all">Genus</option>{genera.map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
        </label>
        {mode==="catalogue"&&parentGroups.length>0?<label className={styles.filterPill} data-active={parent!=="all"}><select className={styles.filterSelect} aria-label="Filter by verified parent species" value={parent} onChange={e=>{setParent(e.target.value);setGenus("all");setVisibleLimit(36)}}><option value="all">Parent species</option>{parentGroups.map(([name,count])=><option key={name} value={name}>{name} ({count})</option>)}</select></label>:null}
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
          <input id="ledger-hero-search" type="search" aria-label="Search Index species" value={query} onChange={event=>{setQuery(event.target.value);setCollectionOnly(false);setWishlistOnly(false)}} placeholder="Search species…" autoComplete="off"/>
          {query ? <button type="button" onClick={()=>{setQuery("");const url=new URL(window.location.href);url.searchParams.delete("q");window.history.replaceState(null,"",url.pathname+url.search+url.hash)}} aria-label="Clear species search">×</button> : null}<button type="submit" aria-label="Show matching species"><PodscapeLineIcon name="arrow-right"/></button>
        </form>
          </>} shortcuts={<PortalShortcutDock portal="leaf-ledger" scope={userId||"guest"} label="Index shortcuts"
          defaults={["discover","identify","collection","wishlist","colonies","request"]}
          features={[
           {id:"discover",label:"Discover",icon:"leaf",onClick:()=>selectCatalogueView("all",true)},
           {id:"identify",label:"Identify Species",icon:"search",onClick:()=>setIdentifyOpen(v=>!v),active:identifyOpen||!!identifyApplied},
           {id:"collection",label:"My Collection",icon:"bookmark",...(signedIn?{onClick:()=>selectCatalogueView("collection",true)}:{href:"/account/login"})},
           {id:"wishlist",label:"Wishlist",icon:"heart",...(signedIn?{onClick:()=>selectCatalogueView("wishlist",true)}:{href:"/account/login"})},
           {id:"colonies",label:"My Colonies",icon:"jar",href:signedIn?"/keeper/collection":"/account/login"},
           {id:"guide",label:"Care Guides",icon:"book",href:"/field-guide"},
           {id:"request",label:"Request Species",icon:"note",...(signedIn?{onClick:()=>setRequestLaunch(value=>value+1)}:{href:"/account/login"})},
           {id:"games",label:"Fun Zone",icon:"gamepad",href:"/fun-zone"},
            {id:"add-photo",label:"Add Photo",icon:"camera",...(signedIn?{onClick:()=>setPhotoLaunch(value=>value+1)}:{href:"/account/login"})},
            {id:"isopods",label:"Isopods",icon:"leaf",onClick:()=>{setOrganism("isopod");setGenus("all");document.getElementById("ledger-directory")?.scrollIntoView({behavior:"smooth"})}},
            {id:"springtails",label:"Springtails",icon:"leaf",onClick:()=>{setOrganism("springtail");setGenus("all");document.getElementById("ledger-directory")?.scrollIntoView({behavior:"smooth"})}},
            {id:"manager",label:"My Colonies",icon:"manager",href:signedIn?"/keeper":"/account/login"},
            {id:"progress",label:"My Progress",icon:"achievement",href:signedIn?"/account/progress":"/account/login"}
          ]}/>}/></div> : null}
    
    {heroMode&&mode==="catalogue"&&(identifyOpen||identifyApplied)?<div className={spotlight.shortcutStrip}><section className={identifyStyles.panel} aria-label="Identify Species"><div className={identifyStyles.header}><strong>Identify Species</strong><div><button type="button" aria-label={identifyOpen?"Minimize identification":"Expand identification"} onClick={()=>setIdentifyOpen(v=>!v)}>{identifyOpen?"−":"+"}</button><button type="button" aria-label="Close identification" onClick={()=>{setIdentifyOpen(false);setIdentifyApplied(null);setIdentifyText("");setIdentifyTraits({})}}>×</button></div></div>{identifyOpen?<form className={identifyStyles.inlineForm} onSubmit={e=>{e.preventDefault();const traits={...identifyTraits};const words=identifyText.toLowerCase().replace(/gray/g,"grey");for(const f of applicableIdentificationFields(identifyGroup)){if(f.key!=="primaryColours"&&f.key!=="patterns")continue;const found=f.options.filter(v=>new RegExp("\\b"+v+"\\b").test(words)||(v==="spotted"&&/\bspots\b/.test(words))||(v==="banded"&&/\bbands\b/.test(words))||(v==="striped"&&/\bstripes\b/.test(words)));if(found.length){if(f.key==="primaryColours"){const ordered=[...found].sort((a,b)=>words.indexOf(a)-words.indexOf(b));traits.primaryColours=ordered.slice(0,1);if(ordered.length>1)traits.secondaryColours=ordered.slice(1)}else traits.patterns=[...found]}}if(!Object.keys(traits).length)return;setIdentifyApplied({group:identifyGroup,traits});setVisibleLimit(36);setIdentifyOpen(false)}}><div className={identifyStyles.group} role="group" aria-label="Organism">{(["isopod","springtail"] as const).map(g=><button key={g} type="button" aria-pressed={identifyGroup===g} onClick={()=>{setIdentifyGroup(g);setIdentifyTraits({})}}>{g==="isopod"?"Isopod":"Springtail"}</button>)}</div><label>Describe what you see<textarea value={identifyText} onChange={e=>setIdentifyText(e.target.value)} placeholder="Black with yellow spots…"/></label><p>Refine your observations (optional)</p>{[{title:"Colour & pattern",keys:["primaryColours","secondaryColours","patterns","sheen"]},{title:"Body shape & size",keys:["bodyShape","surfaceTexture","adultLengthMm"]},{title:"Behaviour",keys:["conglobation"]},{title:"Advanced anatomy",keys:["uropodProjection","furcula"]}].filter(c=>applicableIdentificationFields(identifyGroup).some(f=>c.keys.includes(f.key))).map(c=><details key={c.title} className={identifyStyles.category}><summary>{c.title} {c.keys.filter(k=>Object.keys(identifyTraits).includes(k)).length? " · "+c.keys.filter(k=>Object.keys(identifyTraits).includes(k)).length+" selected":""}</summary>{c.keys.includes("adultLengthMm")?<label>Approximate length (mm)<input type="number" min="0.1" step="any" value={typeof identifyTraits.adultLengthMm==="object"&&!Array.isArray(identifyTraits.adultLengthMm)?identifyTraits.adultLengthMm.min:""} onChange={e=>{const n=Number(e.target.value);setIdentifyTraits(old=>{const next={...old};if(n>0&&Number.isFinite(n))next.adultLengthMm={min:n,max:n};else delete next.adultLengthMm;return next})}}/></label>:null}{applicableIdentificationFields(identifyGroup).filter(f=>c.keys.includes(f.key)&&(f.kind==="single"||f.kind==="multiple")).map(f=><fieldset key={f.key}><legend>{f.label}</legend><div className={identifyStyles.chips}>{f.options.map(v=>{const current=identifyTraits[f.key];const selected=Array.isArray(current)?current.includes(v):current===v;return <button type="button" key={v} className={identifyStyles.chip} aria-pressed={selected} onClick={()=>setIdentifyTraits(old=>{const next={...old};if(f.kind==="single"){if(selected)delete next[f.key];else next[f.key]=v}else{const values=Array.isArray(current)?current:[];const updated=selected?values.filter(x=>x!==v):[...values,v];if(updated.length)next[f.key]=updated;else delete next[f.key]}return next})}>{f.key==="primaryColours"||f.key==="secondaryColours"?<span className={identifyStyles.colourChip}><i aria-hidden="true" style={{background:({cream:"#fff0cc",translucent:"transparent",grey:"#888"} as Record<string,string>)[v]||v}}/>{v}</span>:v}</button>})}</div></fieldset>)}</details>)}<button type="submit" data-ps-action="primary">Find potential matches</button></form>:<p>{results.length} potential matches · Expand to refine.</p>}</section></div>:null}
    {heroMode&&mode==="catalogue"?<div className={spotlight.shortcutStrip}>{catalogueToolbar}<div className={`v2-filter-bar ${styles.filterBar}`}>{filterOptions}</div></div>:null}
    {heroMode&&mode==="catalogue"&&signedIn?<SpeciesRequestButton launchSignal={requestLaunch} onLaunchConsumed={()=>setRequestLaunch(0)} hideTrigger/>:null}
     {heroMode&&mode==="catalogue"&&signedIn?<div><MemberPhotoGallery launcherOnly compact species={gallerySpecies} launchSignal={photoLaunch}/></div>:null}
    <div className={heroMode && mode === "catalogue" ? spotlight.content : undefined}>
    <div className={heroMode && mode === "catalogue" ? "v2-container" : undefined} id={heroMode && mode === "catalogue" ? "ledger-directory" : undefined}>
    <section className="v2-ledger-explorer" aria-labelledby="ledger-directory-title">
     {!(heroMode && mode==="catalogue")?catalogueToolbar:null}
    {!(heroMode&&mode==="catalogue")?<div className={`v2-filter-bar ${styles.filterBar}`} role="search" aria-label={mode === "collection" ? "Search and filter your collection" : "Search and filter the species catalogue"}>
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
      {filterOptions}
    </div>:null}
    <div className={`v2-results-meta ${styles.resultMeta}`}>
      <span id="ledger-directory-title" role="status" aria-live="polite" aria-atomic="true">{mode==="catalogue"&&collectionOnly?"My Collection · ":wishlistOnly?"Wishlist · ":""}{results.length} {identifyApplied?"potential matches":results.length === 1 ? "record" : "records"}</span>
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
      : <div className={"v2-species-grid "+styles.catalogueGrid} onClickCapture={event=>{if((event.target as HTMLElement).closest("a[href^=\"/ledger/\"]"))saveBrowseContext()}}>{visibleResults.map((record, index) => <LedgerSpeciesCard record={record} key={record.id} eagerPhoto={index<4} nativeNavigation={mode==="catalogue"} approvedPhotos={approvedPhotosById[record.id]||EMPTY_SPECIES_PHOTOS} showCollectionAction collected={saved.has(record.id)} wished={wished.has(record.id)} signedIn={signedIn} collectionDetails={collectionDetailsById[record.id]} />).flatMap((card, index) => {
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
  {heroMode&&mode==="catalogue"&&visibleResults.length<results.length?<div style={{display:"flex",justifyContent:"center",padding:"16px 0"}}><button type="button" data-ps-action="secondary" onClick={()=>setVisibleLimit(limit=>limit+36)}>Show more species ({results.length-visibleResults.length} remaining)</button></div>:null}
  </section></div></div></>;
}
