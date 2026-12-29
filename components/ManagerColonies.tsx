"use client";

import { useEffect,useRef,useState } from "react";
import {binCardIdentity,binCardSummary,organismDisplayName,compareColonyNames,compareBinIdentity} from "@/lib/bin-identity";
import {addBinHref,COLONY_WORKSPACE_HREFS,type ColonyDirectoryTask} from "@/lib/colony-workspace-navigation";
import {loggedBins,careSessionMatches,careSessionDueLabel,type CareSessionFilter} from "@/lib/care-session";
import {CARE_SCHEDULE_CHANGED,parseCareReminder,careDaysUntil,type CareReminder} from "@/lib/care-schedule-date";
import {matchesColonySearch} from "@/lib/colony-search";
import {speciesMatchesCollectionView} from "@/lib/collection-views";
import {PortalMedia} from "./PortalMedia";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {canReturnToColoniesPortal} from "./AppSwipeBack";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";
import {CollectionButton} from "./CollectionButton";
import {SpeciesQuickCare} from "./SpeciesQuickCare";
import {QuickAddBin} from "@/components/QuickAddBin";
import { speciesDisplayName, speciesScientificName, type SpeciesRecord } from "@/data/species";
import type { Enclosure } from "@/lib/keeper";
import styles from "./ManagerColonies.module.css";
import {FocusedColonySheet} from "./FocusedColonySheet";
import {PortalShell} from "./PortalShell";
import shell from "./PortalShell.module.css";
import browser from "./ColoniesPortal.module.css";
import ledger from "./LedgerLayout.module.css";

const sortOptions=["recent","name","scientific","bin-name","count"] as const;
type SortOption=typeof sortOptions[number];
function isSortOption(value:unknown):value is SortOption{return sortOptions.includes(value as SortOption);}

export function ManagerColonies({ records, bins, allBins=bins, collectedIds, intent, initialSpecies, initialQuery="", archivedView=false, savedView=false,scope="guest",fixedMode,explicitView=false,externalQuery,onQueryChange,onPopulation,onCare,onBulkCare,selectionVersion=0,initialTask,initialSelectedBin,careDates=null,sessionLogged=[],selectionRequest,onSessionEnd,dedicated=false }: {
  onBulkCare?:(ids:string[])=>void;
  selectionVersion?:number;
  initialTask?:ColonyDirectoryTask;
  initialSelectedBin?:string;
  careDates?:Record<string,string|null>|null;
  sessionLogged?:string[];
  selectionRequest?:{binId:string;version:number}|null;
  onSessionEnd?:()=>void;
  onPopulation?:(binId:string)=>void;
  onCare?:(binId:string)=>void;
  dedicated?:boolean;
  scope?:string;
  externalQuery?:string;
  onQueryChange?:(query:string)=>void;
  fixedMode?:"species"|"bins"; explicitView?:boolean;
  records: SpeciesRecord[];
  bins: Enclosure[];
  collectedIds: string[];
  intent?: "notes";
  initialSpecies?:string;
  initialQuery?:string;
  archivedView?:boolean;
  savedView?:boolean;
  allBins?:{speciesId:string;isArchived:boolean}[];
}) {
  const router=useRouter();
  const [preferredTab, setTab] = useState<"species" | "bins">(savedView||Boolean(initialSpecies)?"species":"bins");
  const [storedQuery, setStoredQuery] = useState(initialQuery);
  const controlledSearch=externalQuery!==undefined;
  const query=externalQuery??storedQuery;
  const setQuery=onQueryChange??setStoredQuery;
  const [selecting,setSelecting]=useState(initialTask==="care"&&!archivedView&&!savedView);
  const [choosingPopulation,setChoosingPopulation]=useState(initialTask==="population"&&!archivedView&&!savedView);
  const [selectedIds,setSelectedIds]=useState<string[]>(()=>initialTask==="care"&&initialSelectedBin&&bins.some(bin=>bin.id===initialSelectedBin&&!bin.isArchived)?[initialSelectedBin]:[]);
  const careSession=selecting&&dedicated&&!archivedView&&!savedView;
  const seenSelectionRequest=useRef<number|null>(null);
  useEffect(()=>{if(selectionRequest&&seenSelectionRequest.current!==selectionRequest.version){seenSelectionRequest.current=selectionRequest.version;setSelecting(true);setChoosingPopulation(false);setSelectedIds([selectionRequest.binId]);}},[selectionRequest]);
  const [sessionFilter,setSessionFilter]=useState<CareSessionFilter>("all");
  const [reminders,setReminders]=useState<Record<string,CareReminder>>({});
  const [scheduleLoaded,setScheduleLoaded]=useState(false);
  useEffect(()=>{
   if(!careSession)return;
   const refresh=()=>{const next:Record<string,CareReminder>={};for(const bin of bins)try{const record=parseCareReminder(JSON.parse(localStorage.getItem("podscape-keeper-reminder-"+bin.id)||"null"));if(record)next[bin.id]=record}catch{}setReminders(next);setScheduleLoaded(true)};
   refresh();window.addEventListener(CARE_SCHEDULE_CHANGED,refresh);window.addEventListener("storage",refresh);window.addEventListener("focus",refresh);const timer=window.setInterval(refresh,60000);
   return()=>{window.removeEventListener(CARE_SCHEDULE_CHANGED,refresh);window.removeEventListener("storage",refresh);window.removeEventListener("focus",refresh);window.clearInterval(timer)};
  },[careSession,bins]);
  const logged=loggedBins(sessionLogged);
  const careDays=new Map(bins.map(bin=>[bin.id,careDaysUntil(reminders[bin.id],new Date())]));
  const dueCount=bins.filter(bin=>(careDays.get(bin.id)??Infinity)<=0).length;
  const loggedCount=bins.filter(bin=>logged.has(bin.id)).length;
  const previousSelectionVersion=useRef(selectionVersion);
  useEffect(()=>{if(previousSelectionVersion.current!==selectionVersion){previousSelectionVersion.current=selectionVersion;setSelectedIds([])}},[selectionVersion]);
  const taskMode=selecting||choosingPopulation;
  const tab=taskMode?"bins":fixedMode??preferredTab;
  const [expanded,setExpanded]=useState<string|null>(initialSpecies||null);
  const binHref=(id:string)=>"/keeper/"+id+(intent==="notes"?"?panel=observation#observation":"");
  const [genus, setGenus] = useState("all");
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [care, setCare] = useState("all");
  const [sort, setSort] = useState<SortOption>("recent");
  const view=savedView?"saved":archivedView?"archived":"active";
  const storageKey="podscape-colony-browser:"+scope+":"+view;
  const preferencesKey="podscape-colony-view-preferences:"+scope+":"+view;
  const [memoryReady,setMemoryReady]=useState(false);
  useEffect(()=>{
    try{
      // Route decides the collection view. A remembered previous tab must never redirect users away from active bins.
      sessionStorage.setItem("podscape-colony-view:"+scope,view);
      const raw=sessionStorage.getItem(storageKey),saved=raw?JSON.parse(raw):null;
      const savedPreferences=JSON.parse(localStorage.getItem(preferencesKey)||"null");
      if(initialTask){
        // Task entrances start fresh without overriding the normal directory preferences.
        setQuery(initialQuery);setGenus("all");setCare("all");setSort("recent");setExpanded(null);
      }else if(initialSpecies){
        // Explicit species deep links always take precedence over remembered search/filter state.
        // Otherwise a previous query can make the requested colony appear to be missing.
        setTab("species");setExpanded(initialSpecies);
        setQuery("");setGenus("all");setCare("all");setSort("recent");
      }else if(initialQuery){setTab(savedView?"species":"bins");setQuery(initialQuery);setGenus("all");setCare("all");setSort("recent");setExpanded(null);}
      else if(saved&&typeof saved==="object"){
        if(!controlledSearch&&typeof saved.query==="string")setQuery(saved.query.slice(0,200));
        if(!explicitView&&!savedView&&["species","bins"].includes(saved.tab))setTab(saved.tab);
        if(typeof saved.genus==="string")setGenus(saved.genus);
        if(typeof saved.care==="string")setCare(saved.care);
        if(isSortOption(saved.sort))setSort(savedView&&["count","bin-name"].includes(saved.sort)?"recent":saved.sort);
        if(typeof saved.expanded==="string")setExpanded(saved.expanded);
        if(!controlledSearch&&Number.isFinite(saved.scrollY))requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,saved.scrollY)));
      }
      if(!initialTask&&!initialSpecies&&!initialQuery&&savedPreferences&&typeof savedPreferences==="object"){
        if(savedPreferences.tab==="species"||savedPreferences.tab==="bins"){if(!savedView)setTab(savedPreferences.tab);}
        if(typeof savedPreferences.genus==="string")setGenus(savedPreferences.genus);
        if(typeof savedPreferences.care==="string")setCare(savedPreferences.care);
        if(isSortOption(savedPreferences.sort))setSort(savedView&&["count","bin-name"].includes(savedPreferences.sort)?"recent":savedPreferences.sort);
        if(!dedicated&&typeof savedPreferences.filtersOpen==="boolean")setFiltersOpen(savedPreferences.filtersOpen);
      }
    }catch{/* Browser memory is optional. */}
    setMemoryReady(true);
  },[storageKey,preferencesKey,scope,view,explicitView,initialSpecies,initialQuery,intent,savedView,controlledSearch,setQuery,dedicated,initialTask]);
  useEffect(()=>{
    if(!memoryReady||initialTask)return;
    let position=window.scrollY;
    const save=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify({query,tab:fixedMode??preferredTab,genus,care,sort,expanded,scrollY:position}));}catch{}};
    save();let timer:ReturnType<typeof setTimeout>|undefined;
    const onScroll=()=>{position=window.scrollY;clearTimeout(timer);timer=setTimeout(save,150)};
    window.addEventListener("scroll",onScroll,{passive:true});
    return()=>{clearTimeout(timer);window.removeEventListener("scroll",onScroll);save();};
  },[memoryReady,initialTask,storageKey,query,fixedMode,preferredTab,genus,care,sort,expanded]);
  // Persist the keeper's personal filter/sort preferences across routes and app sessions.
  // Never overwrite them when following a one-off species deep link.
  useEffect(()=>{
    if(!memoryReady||initialTask||initialSpecies||initialQuery)return;
    try{localStorage.setItem(preferencesKey,JSON.stringify({tab:fixedMode??preferredTab,genus,care,sort,filtersOpen:dedicated?false:filtersOpen}));}
    catch{/* Private browsing may disable storage. */}
  },[memoryReady,initialTask,preferencesKey,initialSpecies,initialQuery,fixedMode,preferredTab,genus,care,sort,filtersOpen,dedicated]);
  const binsBySpecies=new Map<string,Enclosure[]>();
  for(const bin of bins){const group=binsBySpecies.get(bin.speciesId)||[];group.push(bin);binsBySpecies.set(bin.speciesId,group);}
  const speciesTotals=new Map([...binsBySpecies].map(([id,group])=>[id,group.reduce((total,bin)=>total+bin.quantity,0)]));
  const recentFor=(record:SpeciesRecord)=>Math.max(Date.parse(record.updatedAt)||0,...(binsBySpecies.get(record.id)||[]).map(bin=>Date.parse(bin.updatedAt)||0));
  const saved = new Set(collectedIds);
  const entries = records.filter(record => speciesMatchesCollectionView(record.id,savedView?"saved":archivedView?"archived":"active",saved,allBins));
  const speciesMap = new Map(records.map(record => [record.id, record]));
  const genera = [...new Set(entries.map(record => record.genus).filter(Boolean))].sort();
  const careLevels = [...new Set(entries.map(record => record.careLevel).filter(Boolean))].sort();
  const speciesFields=(record?:SpeciesRecord)=>record?[speciesDisplayName(record),record.morph,speciesScientificName(record),record.catalogueNumber,record.genus,record.species]:[];
  const matchesSpeciesFilters=(record?:SpeciesRecord)=>(genus==="all"||record?.genus===genus)&&(care==="all"||record?.careLevel===care);
  const visibleSpecies = entries.filter(record =>
    matchesSpeciesFilters(record)&&
    (matchesColonySearch(query,speciesFields(record))||(binsBySpecies.get(record.id)||[]).some(bin=>matchesColonySearch(query,[...speciesFields(record),bin.name,bin.label])))
  ).sort((a,b) => (sort === "name" || sort === "bin-name") ? compareColonyNames(organismDisplayName(a),organismDisplayName(b)) : sort === "scientific" ? compareColonyNames(speciesScientificName(a),speciesScientificName(b))||compareColonyNames(organismDisplayName(a),organismDisplayName(b)) : sort === "count" ?
    (speciesTotals.get(b.id)||0) - (speciesTotals.get(a.id)||0) : recentFor(b)-recentFor(a));
  if(initialSpecies){const position=visibleSpecies.findIndex(record=>record.id===initialSpecies);if(position>0)visibleSpecies.unshift(...visibleSpecies.splice(position,1));}
  const visibleBins = bins.filter(bin => {
    const record = speciesMap.get(bin.speciesId);
    return (!dedicated||matchesSpeciesFilters(record))&&matchesColonySearch(query,[bin.name,bin.label,...speciesFields(record)])&&(!careSession||careSessionMatches(sessionFilter,logged.has(bin.id),careDays.get(bin.id)??null));
  }).sort((a,b)=>sort==="name"||sort==="scientific"||sort==="bin-name"?compareBinIdentity(a,speciesMap.get(a.speciesId),b,speciesMap.get(b.speciesId),sort):sort==="count"?b.quantity-a.quantity:Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const canSelect=dedicated&&!savedView&&!archivedView&&!choosingPopulation&&!!onBulkCare;
  const selection=selectedIds.filter(id=>bins.some(bin=>bin.id===id&&!bin.isArchived));
  const visibleIds=visibleBins.map(bin=>bin.id);
  const allVisible=visibleIds.length>0&&visibleIds.every(id=>selection.includes(id));
  const hiddenCount=selection.filter(id=>!visibleIds.includes(id)).length;
  const toggleBin=(id:string)=>setSelectedIds(old=>old.includes(id)?old.filter(value=>value!==id):old.length<500?[...old,id]:old);
  const stopSelecting=()=>{setSelecting(false);setSelectedIds([]);setSessionFilter("all");onSessionEnd?.()};
  const activeFilters=genus!=="all"||care!=="all"||sort!=="recent"||(!fixedMode&&preferredTab==="species"&&!savedView);
  const sortLabels:Record<SortOption,string>={recent:"Recently updated",name:"Morph name (A–Z)",scientific:"Scientific name (A–Z)","bin-name":"Bin name (A–Z)",count:"Population (highest first)"};
  const availableSorts=sortOptions.filter(value=>(value!=="bin-name"||tab==="bins")&&(value!=="count"||!savedView));
  const closeDirectory=()=>{if(canReturnToColoniesPortal())router.back();else router.replace("/keeper/collection");};
  function reset(clearSearch=true){if(careSession&&clearSearch)setSessionFilter("all");if(clearSearch)setQuery("");setGenus("all");setCare("all");setSort("recent");if(dedicated&&!fixedMode&&!selecting)setTab("bins");}
  const filterButton=<button type="button" className={dedicated?styles.directoryFilter:styles.filterToggle} aria-label={activeFilters&&dedicated?"Filters and sorting, active":"Filters and sorting"} aria-expanded={filtersOpen} aria-haspopup={dedicated?"dialog":undefined} aria-controls={filtersOpen?"colony-collection-filters":undefined} onClick={()=>setFiltersOpen(v=>!v)}><PodscapeLineIcon name="filter"/><span>{dedicated?"Sort & filter":"Filter"}</span>{dedicated&&activeFilters?<i className={styles.filterDot} aria-hidden="true"/>:null}</button>;
  const viewTabs=<div className={styles.collectionTabs} role="group" aria-label="Collection views">{(["active","saved","archived"] as const).map(item=><Link key={item} href={"/keeper/collection?view="+item} replace aria-current={view===item?"page":undefined}>{item==="active"?"Active":item==="saved"?"Saved":"Archived"}</Link>)}</div>;
  const filterControls=<>
      {dedicated&&!fixedMode&&!savedView&&!taskMode?<div className={styles.browseMode}><span>Group by</span><div className={styles.tabs} role="group" aria-label="Group collection by">
      <button type="button" className={tab==="species"?styles.selected:""} aria-pressed={tab==="species"} onClick={()=>{setTab("species");if(sort==="bin-name")setSort("name");}}>Species</button>
      <button type="button" className={tab==="bins"?styles.selected:""} aria-pressed={tab==="bins"} onClick={()=>{setTab("bins");}}>Bins</button>
    </div></div>:null}
      {dedicated?<div className={styles.directoryFilterFields}>
        <fieldset className={styles.sortChoices}><legend>Sort by</legend>{availableSorts.map(value=><label key={value}><input type="radio" name="colony-sort" checked={(tab==="species"&&sort==="bin-name"?"name":sort)===value} onChange={()=>setSort(value)}/><span>{sortLabels[value]}</span></label>)}</fieldset>
        <div className={styles.indexFilterFields}>
          <label className={styles.indexFilterLabel}>Genus<span className={ledger.filterPill} data-active={genus!=="all"}><select className={ledger.filterSelect} aria-label="Filter by genus" value={genus} onChange={e=>setGenus(e.target.value)}><option value="all">All genera</option>{genera.map(g=><option value={g} key={g}>{g}</option>)}</select></span></label>
          <label className={styles.indexFilterLabel}>Care level<span className={ledger.filterPill} data-active={care!=="all"}><select className={ledger.filterSelect} aria-label="Filter by care level" value={care} onChange={e=>setCare(e.target.value)}><option value="all">All levels</option>{careLevels.map(c=><option key={c} value={c}>{c}</option>)}</select></span></label>
        </div>
      </div>:<>      {tab==="species" && <>
        <select aria-label="Filter by genus" value={genus} onChange={e=>setGenus(e.target.value)}><option value="all">Genus</option>{genera.map(g=><option value={g} key={g}>{g}</option>)}</select>
        <select aria-label="Filter by care level" value={care} onChange={e=>setCare(e.target.value)}><option value="all">Care level</option>{careLevels.map(c=><option key={c} value={c}>{c}</option>)}</select>
      </>}
      <select aria-label="Sort records" value={tab==="species"&&sort==="bin-name"?"name":sort} onChange={e=>{if(isSortOption(e.target.value))setSort(e.target.value)}}><option value="recent">Sort: Recent</option><option value="name">Sort: Morph name (A–Z)</option><option value="scientific">Sort: Scientific name (A–Z)</option>{tab==="bins"?<option value="bin-name">Sort: Bin name (A–Z)</option>:null}{!savedView?<option value="count">Sort: Count</option>:null}</select>
</>}
    </>;
  return <section id="colonies" className={dedicated?styles.directory+(selecting?" "+styles.selecting:""):styles.section} aria-label={dedicated?"Colony Care":"My Colonies"}>
    {dedicated?<PortalShell className={styles.workspaceHero} title="Colony Care" icon="droplet" actions={<button data-ps-action="icon" type="button" onClick={closeDirectory} aria-label="Close Colony Care"><PodscapeLineIcon name="close"/></button>} search={<form className={shell.searchField} role="search" aria-label="Search your collection" onSubmit={e=>{e.preventDefault();(document.activeElement as HTMLElement)?.blur();requestAnimationFrame(()=>document.getElementById("colony-results")?.scrollIntoView({block:"start"}))}}><PodscapeLineIcon name="search"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={savedView?"Search saved species…":"Search bins or species…"} aria-label="Search your colonies" autoComplete="off" spellCheck={false} maxLength={200}/>{query?<button type="button" aria-label="Clear search" onClick={()=>setQuery("")}><PodscapeLineIcon name="close"/></button>:null}<button type="submit" aria-label="Show matching records"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={careSession?<div className={styles.sessionOverview}>
      <div className={styles.sessionMetrics}><span><strong>{loggedCount}/{bins.length}</strong> logged</span><span><strong>{scheduleLoaded?dueCount:"—"}</strong> misting due</span></div>
      <progress className={styles.sessionProgress} aria-label="Bins with care or inspection logged this session" value={loggedCount} max={Math.max(1,bins.length)}/>
      <div className={browser.viewTabs} role="group" aria-label="Care session filter">{(["all","due","logged"] as const).map(item=><button key={item} type="button" aria-pressed={sessionFilter===item} onClick={()=>setSessionFilter(item)}>{item==="all"?"All bins":item==="due"?"Needs care":"Logged"}</button>)}</div>
    </div>:null}/>:null}
    {dedicated&&!taskMode?viewTabs:null}
    <div className={styles.titleRow}>{!dedicated&&<div><h2>{savedView?"Saved for later":archivedView?"Archived bins":tab==="species"?"Your species":"Your bins"}</h2></div>}<span className={styles.browserCount}>{savedView?visibleSpecies.length:tab==="species"?visibleSpecies.length:visibleBins.length} {tab==="species"||savedView?"species":"bins"}</span>{dedicated?<div className={styles.directoryTools}>{filterButton}{careSession?<button className={styles.directorySelect} type="button" onClick={stopSelecting}><PodscapeLineIcon name="check"/>Finish</button>:canSelect?<button className={styles.directorySelect} type="button" aria-pressed={selecting} onClick={()=>selecting?stopSelecting():setSelecting(true)}><PodscapeLineIcon name="check"/>Select</button>:null}{choosingPopulation?<button className={styles.directorySelect} data-cancel="true" type="button" onClick={()=>setChoosingPopulation(false)}><PodscapeLineIcon name="close"/>Cancel</button>:null}{!taskMode?<Link className={styles.directoryAdd} href={addBinHref()} data-ps-action="secondary"><PodscapeLineIcon name="bin"/>Add bin</Link>:null}</div>:null}</div>
    {choosingPopulation?<p className={styles.populationPrompt}>Choose a bin to update its population.</p>:null}
    {selecting?<div className={styles.selectionControls}><span>{careSession?"Select bins to record care":"Tap bins to select"}</span><button type="button" className={styles.selectShown} disabled={!visibleIds.length} onClick={()=>setSelectedIds(old=>allVisible?old.filter(id=>!visibleIds.includes(id)):[...new Set([...old,...visibleIds])].slice(0,500))}>{allVisible?"Deselect shown":visibleIds.length===bins.length?"Select all":"Select shown"}</button></div>:null}
    {!dedicated&&!fixedMode&&!savedView?<div className={styles.browseMode}><span>Group by</span><div className={styles.tabs} role="group" aria-label="Group collection by">
      <button type="button" className={tab==="species"?styles.selected:""} aria-pressed={tab==="species"} onClick={()=>{setTab("species");setGenus("all");setCare("all");if(sort==="bin-name")setSort("name");}}>Species</button>
      <button type="button" className={tab==="bins"?styles.selected:""} aria-pressed={tab==="bins"} onClick={()=>{setTab("bins");setGenus("all");setCare("all");}}>Bins</button>
    </div></div>:null}
    {intent==="notes"?<p style={{color:"var(--text-secondary)",fontSize:".82rem",margin:"0 0 12px"}}>Select a bin to add a dated observation to its care history.</p>:null}
    {!dedicated?<div className={styles.searchRow}>{!controlledSearch?<div className={styles.search}><PodscapeLineIcon name="search" /><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==="species"?"Find a species…":"Find a bin or species…"} aria-label="Search your colonies" /></div>:null}{filterButton}</div>:null}
    {dedicated?filtersOpen?<FocusedColonySheet title="Filters & sorting" onClose={()=>setFiltersOpen(false)} disabled={false} dirty={false} saving={false} footer={<div className={styles.filterFooter}><button data-ps-action="text" type="button" onClick={()=>reset(false)}>Reset</button><button data-ps-action="primary" type="button" onClick={()=>setFiltersOpen(false)}>Done</button></div>}><div id="colony-collection-filters" className={styles.sheetFilters+" "+ledger.filterBar}>{filterControls}</div></FocusedColonySheet>:null:<div id="colony-collection-filters" className={styles.filters} hidden={!filtersOpen}>{filterControls}</div>}
    <div id="colony-results" tabIndex={-1} className={styles.cards}>
    {savedView?visibleSpecies.map(record=>{
      const eligible=record.status==="published"&&!record.archivedAt;
      const identity=<><span className={styles.binRowPhoto}><PortalMedia src={record.image} kind="species" icon="leaf" focalX={record.imagePositionX??50} focalY={record.imagePositionY??50}/></span><span className={styles.binRowDetails}><strong>{organismDisplayName(record)||speciesDisplayName(record)}</strong><small>{speciesScientificName(record)}</small></span>{eligible?<span className={styles.arrow} aria-hidden="true">›</span>:null}</>;
      return <article key={record.id} className={styles.savedRow}>{eligible?<Link className={styles.binRowLink} href={"/ledger/"+record.slug}>{identity}</Link>:<div className={styles.binRowLink}>{identity}</div>}
       <div className={styles.savedRowActions}>{eligible?<Link data-ps-action="secondary" href={addBinHref(record.id)}>+ Add bin</Link>:null}<CollectionButton speciesId={record.id} speciesName={speciesDisplayName(record)} initialCollected signedIn compact savedRemoval/></div>
      </article>;
    }):tab==="species" ? visibleSpecies.map(record=>{
      const owned = binsBySpecies.get(record.id)||[];
      const total = owned.reduce((sum,bin)=>sum+bin.quantity,0);
      const status = owned.find(bin=>bin.isPrimary)?.status || owned[0]?.status;
      const open=expanded===record.id;
      return <article key={record.id} className={styles.speciesGroup}>
        <button type="button" className={styles.card} aria-expanded={open} aria-controls={"species-bins-"+record.id}
          onClick={()=>setExpanded(open?null:record.id)}>
          <span className={styles.photo}><PortalMedia src={record.image} kind="species" icon="leaf" focalX={record.imagePositionX??50} focalY={record.imagePositionY??50}/></span>
          <span className={styles.cardBody}><strong>{organismDisplayName(record)}</strong><em>{speciesScientificName(record)}</em>
            <small>{owned.length?archivedView?"Archived bins":"Your active bins":"Saved species · No bins created"}</small>
            {!savedView?<span className={styles.counts}><span><PodscapeLineIcon name="bin"/>{owned.length} {owned.length===1?"bin":"bins"}</span>{owned.length?<span><PodscapeLineIcon name="community"/>{total} recorded</span>:null}</span>:null}
          </span>
          <span className={styles.expandArrow} aria-hidden="true">{open?"⌃":"⌄"}</span>
        </button>
        {record.status==="published"&&!record.archivedAt?<Link className={styles.profileLink} href={"/ledger/"+record.slug}>Species profile →</Link>:null}
        {open?<div id={"species-bins-"+record.id} className={styles.groupDetails}>
          {owned.length?owned.map(bin=><div className={styles.groupBin} key={bin.id}>
            <Link href={binHref(bin.id)}><strong>{binCardIdentity(bin,record).title}</strong><small>{binCardIdentity(bin,record).scientific}</small><small>{binCardSummary(bin,record)}</small></Link>
            {!archivedView&&onPopulation?<button data-ps-action="secondary" type="button" aria-label={"Update population for "+binCardIdentity(bin,record).title} onClick={()=>onPopulation(bin.id)}><PodscapeLineIcon name="community"/>Population</button>:null}
            {!archivedView&&onCare?<button data-ps-action="secondary" type="button" aria-label={"Quick Care for "+binCardIdentity(bin,record).title} onClick={()=>onCare(bin.id)}><PodscapeLineIcon name="droplet"/>Care</button>:null}
          </div>):<p className={styles.noBins}>This species is saved for reference. No enclosure has been created.</p>}

          <div className={styles.groupActions}>
          {!archivedView?(dedicated?<Link data-ps-action="secondary" href={addBinHref(record.id)}>+ Add bin</Link>:<QuickAddBin speciesId={record.id} speciesName={speciesDisplayName(record)} existingNames={owned.map(bin=>bin.name)}/>):null}
          {!archivedView&&owned.length>1?(dedicated&&onBulkCare?<Link data-ps-action="secondary" href={COLONY_WORKSPACE_HREFS.care+"&species="+encodeURIComponent(record.id)}>Care for species</Link>:<SpeciesQuickCare bins={owned.map(({id,name,label})=>({id,name,label}))} speciesName={speciesDisplayName(record)}/>):null}
          {!archivedView&&!savedView?<CollectionButton speciesId={record.id} speciesName={speciesDisplayName(record)} initialCollected={saved.has(record.id)} signedIn compact/>:null}
          </div>
        </div>:null}
      </article>;
    }) : visibleBins.map(bin=>{
      const record=speciesMap.get(bin.speciesId);
      if(choosingPopulation)return <button type="button" key={bin.id} className={styles.populationBin} onClick={()=>onPopulation?.(bin.id)} aria-label={"Update population for "+binCardIdentity(bin,record).title+" "+bin.name}>
        <span className={styles.binRowPhoto}><PortalMedia src={record?.image} kind="species" icon="leaf" focalX={record?.imagePositionX??50} focalY={record?.imagePositionY??50}/></span>
        <span className={styles.binRowDetails}><strong>{binCardIdentity(bin,record).title}</strong><small>{binCardIdentity(bin,record).scientific}</small><small>{binCardSummary(bin,record)}</small></span><PodscapeLineIcon name="arrow-right"/></button>;
      if(selecting)return <button type="button" key={bin.id} className={styles.selectBin} aria-pressed={selection.includes(bin.id)} disabled={!selection.includes(bin.id)&&selection.length>=500} onClick={()=>toggleBin(bin.id)} aria-label={"Select "+binCardIdentity(bin,record).title+" "+bin.name}>
        <span className={styles.binRowPhoto}><PortalMedia src={record?.image} kind="species" icon="leaf" focalX={record?.imagePositionX??50} focalY={record?.imagePositionY??50}/></span>
        <span className={styles.binRowDetails}><strong>{binCardIdentity(bin,record).title}</strong><small>{binCardIdentity(bin,record).scientific}</small>{careSession?<><small>{[binCardIdentity(bin,record).binName,bin.label].filter(Boolean).join(" · ")}</small><small>{careDates===null||!(bin.id in careDates)?"Care history unavailable":careDates[bin.id]?scheduleLoaded?"Last care/check: "+new Date(careDates[bin.id]!).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"Loading last care…":"No care logged yet"}</small><span className={styles.careState} data-due={(careDays.get(bin.id)??Infinity)<=0}>{logged.has(bin.id)?<><PodscapeLineIcon name="check"/>Logged</>:null}{scheduleLoaded?<span>{careSessionDueLabel(careDays.get(bin.id)??null)}</span>:null}</span></>:<small>{binCardSummary(bin,record)}</small>}</span><span className={styles.selectionCheck}>{selection.includes(bin.id)?<PodscapeLineIcon name="check"/>:null}</span></button>;
      return <div className={styles.binRow} key={bin.id}>
        <Link className={styles.binRowLink} href={binHref(bin.id)} aria-label={"Open "+binCardIdentity(bin,record).title}>
          <span className={styles.binRowPhoto}><PortalMedia src={record?.image} kind="species" icon="leaf" focalX={record?.imagePositionX??50} focalY={record?.imagePositionY??50}/></span>
          <span className={styles.binRowDetails}><strong>{binCardIdentity(bin,record).title}</strong><small>{binCardIdentity(bin,record).scientific}</small><small>{binCardSummary(bin,record)}</small></span><span aria-hidden="true" className={styles.arrow}>›</span>
        </Link>
        <div className={styles.binRowActions} hidden={archivedView||(!onCare&&!onPopulation)}>{!archivedView&&onPopulation?<button data-ps-action="secondary" type="button" aria-label={"Update population for "+binCardIdentity(bin,record).title} onClick={()=>onPopulation(bin.id)}><PodscapeLineIcon name="community"/>Population</button>:null}
            {!archivedView&&onCare?<button data-ps-action="secondary" type="button" aria-label={"Quick Care for "+binCardIdentity(bin,record).title} onClick={()=>onCare(bin.id)}><PodscapeLineIcon name="droplet"/>Care</button>:null}
        </div>
      </div>;
    })}
    {((tab==="species" && !visibleSpecies.length)||(tab==="bins"&&!visibleBins.length))&&<div className={styles.empty}><p>{(tab==="bins"?bins.length:entries.length)?(careSession&&sessionFilter==="due"?"No matching bins with misting due.":careSession&&sessionFilter==="logged"?"No matching bins logged this session.":"No matching records."):savedView?"No saved species without bins. Save a species from Leaf Ledger to find it here.":archivedView?"No archived bins.":"No active colonies yet. Add a bin for a saved species to get started."}</p>{(tab==="bins"?bins.length:entries.length)?<button onClick={()=>reset()} type="button">Clear filters</button>:<Link href={savedView?"/ledger":"/keeper/collection?view=saved"}>{savedView?"Browse Leaf Ledger →":"View saved species →"}</Link>}</div>}
    </div>
    {selecting&&selection.length>0?<div className={styles.selectionBar}><span role="status"><strong>{selection.length} selected</strong>{hiddenCount?<small>{hiddenCount} outside filters</small>:null}{selection.length===500?<small>Maximum 500 bins</small>:null}</span><button data-ps-action="secondary" type="button" onClick={()=>setSelectedIds([])} disabled={!selection.length}>Clear</button><button data-ps-action="primary" type="button" disabled={!selection.length} onClick={()=>onBulkCare?.(selection)}><PodscapeLineIcon name="droplet"/>Log care</button></div>:null}
  </section>;
}
