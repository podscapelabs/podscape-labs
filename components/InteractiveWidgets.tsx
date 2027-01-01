"use client";
import {useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import type {WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import calc from "./SubstrateCalculatorWidget.module.css";
import {FocusedColonySheet} from "./FocusedColonySheet";
import {taskWidgetPage} from "@/lib/task-widget-pages";
import {indexDepths,dimensionDisplay,substrateLitres,substrateResult,substrateResultRange,SUBSTRATE_UNIT_KEY,CM_PER_INCH,type DimensionInput,type SubstrateUnit} from "@/lib/substrate-calculator";
type Choice={id:string;title:string;href:string;detail?:string;group?:string;icon?:PodscapeIconName};
export function InteractiveWidgetPanel({title,icon,children,inline=false}:{title:string;icon:PodscapeIconName;children:ReactNode;inline?:boolean}){
 return <section className={styles.panel+(inline?" "+styles.inlineTool:"")} aria-label={title}>{!inline&&<header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header>}{children}</section>;
}
export function DiscoveryWidget({title,icon,choices,size,action="Explore",empty="No matching entries yet.",presentation}:{title:string;icon:PodscapeIconName;choices:Choice[];size:WidgetSize;action?:string;empty?:string;presentation?:"game"}){
 const [selected,setSelected]=useState(""),[group,setGroup]=useState("");
 const groups=[...new Set(choices.map(item=>item.group).filter((g):g is string=>Boolean(g)))];
 const eligible=choices.filter(item=>size!=="large"||!group||item.group===group);
 const item=eligible.find(item=>item.id===selected)||eligible[0];
 function shuffle(){const others=eligible.filter(next=>next.id!==item?.id);if(others.length)setSelected(others[Math.floor(Math.random()*others.length)].id)}
 return <InteractiveWidgetPanel title={title} icon={icon}>{size==="large"&&groups.length>1?<select aria-label={title+" category"} value={group} onChange={e=>{setGroup(e.target.value);setSelected("")}}><option value="">All categories</option>{groups.map(g=><option key={g}>{g}</option>)}</select>:null}<div className={styles.body} aria-live="polite">{item?presentation==="game"?<div className={styles.gameDiscovery}><span className={styles.gameDiscoveryIcon}><PodscapeLineIcon name={item.icon||"gamepad"}/></span><div>{item.group?<small>{item.group}</small>:null}<strong className={styles.headline}>{item.title}</strong>{size==="large"&&item.detail?<small>{item.detail}</small>:null}</div></div>:<><strong className={styles.headline}>{item.title}</strong>{size==="large"&&item.detail?<small>{item.detail}</small>:null}</>:<small>{empty}</small>}</div>{item?<div className={styles.actions}>{eligible.length>1?<button type="button" onClick={shuffle}>Shuffle</button>:null}<Link href={item.href}>{action} →</Link></div>:null}</InteractiveWidgetPanel>
}
export function QuickBinWidget({bins,onOpen,size}:{bins:{id:string;displayName:string;quantity:number}[];onOpen:(action:"care"|"notes"|"population",id:string)=>void;size:WidgetSize}){
 const [id,setId]=useState("");
 const selected=bins.find(b=>b.id===id);
 return <InteractiveWidgetPanel title="Quick Bin Actions" icon="jar"><select aria-label="Select colony for quick actions" value={selected?.id||""} onChange={e=>setId(e.target.value)}><option value="">Choose a colony</option>{bins.map(bin=><option value={bin.id} key={bin.id}>{bin.displayName}</option>)}</select>{size==="large"&&selected?<small>{selected.quantity.toLocaleString("en-CA")} recorded · Choose an action to review and save.</small>:null}<div className={styles.actions}><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("care",selected.id)}>Care</button><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("notes",selected.id)}>Note</button><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("population",selected.id)}>Count</button></div>{!bins.length?<Link href="/keeper/new">Add a bin →</Link>:null}</InteractiveWidgetPanel>
}
type Task={id:string;title:string;done:boolean};
export function TodayPlanWidget({scope,size}:{scope:string;size:WidgetSize}){
 const key="podscape-today-plan-v1:"+scope;
 const [tasks,setTasks]=useState<Task[]>([]),[draft,setDraft]=useState(""),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
 const [page,setPage]=useState(0),[adding,setAdding]=useState(false);
 useEffect(()=>{setReady(false);setPage(0);const load=()=>{try{const raw=JSON.parse(localStorage.getItem(key)||"[]");setTasks(Array.isArray(raw)?raw.filter(t=>t&&typeof t.id==="string"&&typeof t.title==="string"&&typeof t.done==="boolean").slice(0,12):[])}catch{setTasks([])}};load();setReady(true);const sync=(e:StorageEvent)=>{if(e.key===key)load()};window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync)},[key]);
 function save(next:Task[]){setTasks(next);try{localStorage.setItem(key,JSON.stringify(next));setNotice("")}catch{setNotice("Not saved on this device.")}}
 const remaining=tasks.filter(t=>!t.done),compact=size!=="large";
 const {pageSize,pages,index,shown}=taskWidgetPage(tasks,size,page);
 const full=tasks.length>=12;
 function add(){const title=draft.trim();if(!ready||!title||tasks.length>=12)return;save([...tasks,{id:crypto.randomUUID(),title,done:false}]);setDraft("");setAdding(false);setPage(Math.floor(tasks.length/pageSize))}
 const form=<form className={styles.todoForm} onSubmit={e=>{e.preventDefault();add()}}><input aria-label="New personal task" placeholder="Add task…" maxLength={80} value={draft} onChange={e=>setDraft(e.target.value)} autoFocus={compact&&adding}/><button type="submit" disabled={!ready||!draft.trim()||tasks.length>=12}>Add</button>{compact&&<button type="button" aria-label="Cancel adding task" onClick={()=>setAdding(false)}>×</button>}</form>;
 return <section className={styles.panel+" "+styles.todo} data-tool-size={size} aria-label="My To-do List">
  <header><h2>My To-do List</h2>{ready&&tasks.length>0&&<small className={styles.taskCount} aria-live="polite">{remaining.length?remaining.length+" left":"All done"}</small>}</header>
  {compact&&adding?form:<>
   <div className={styles.taskViewport} aria-label="Tasks">{shown.length?shown.map(t=><div className={styles.task} key={t.id}><label><input type="checkbox" checked={t.done} disabled={!ready} onChange={e=>save(tasks.map(item=>item.id===t.id?{...item,done:e.target.checked}:item))}/><span title={t.title} className={t.done?styles.doneTask:undefined}>{t.title}</span></label><button type="button" aria-label={"Remove "+t.title} onClick={()=>save(tasks.filter(item=>item.id!==t.id))}><PodscapeLineIcon name="close"/></button></div>):<small className={styles.todoEmpty}>{ready?"No tasks yet":"Loading tasks…"}</small>}</div>
   {compact?<div className={styles.taskNav}>
    {pages>1&&<div className={styles.taskPageControls} role="group" aria-label="Task page navigation"><button type="button" aria-label="Previous task page" disabled={index===0} onClick={()=>setPage(index-1)}><PodscapeLineIcon name="arrow-right"/></button><span className="sr-only" aria-live="polite">Page {index+1} of {pages}</span><button type="button" aria-label="Next task page" disabled={index===pages-1} onClick={()=>setPage(index+1)}><PodscapeLineIcon name="arrow-right"/></button></div>}
    <button className={styles.taskAdd} type="button" aria-label="Add task" title={full?"List full. Remove a task to add another.":"Add task"} disabled={!ready||full} onClick={()=>setAdding(true)}><span aria-hidden="true">+</span>{size==="medium"&&" Add task"}</button>
   </div>:<>{!full&&form}<div className={styles.todoFoot}><small>{full?"List full — remove a task to add another.":"Saved on this device"}</small>{tasks.some(t=>t.done)&&<button type="button" onClick={()=>save(remaining)}>Clear completed</button>}</div></>}
  </>}
  {notice&&<small role="status">{notice}</small>}
 </section>
}
export function BudgetFinderWidget({products,size}:{products:{id:string;title:string;href:string;priceCents:number}[];size:WidgetSize}){
 const [budget,setBudget]=useState("25");
 const matches=products.filter(p=>p.priceCents<=Number(budget)*100).sort((a,b)=>a.priceCents-b.priceCents);
 return <InteractiveWidgetPanel title="Budget Finder" icon="shop"><select aria-label="Maximum listed price in Canadian dollars" value={budget} onChange={e=>setBudget(e.target.value)}>{[10,25,50,100,250].map(n=><option value={n} key={n}>Up to C$ {n}</option>)}</select><div className={styles.body}><strong aria-live="polite">{matches.length} {matches.length===1?"listing":"listings"}</strong>{size==="large"?matches.slice(0,4).map(p=><Link key={p.id} href={p.href}>{p.title} · C$ {(p.priceCents/100).toFixed(2)}</Link>):null}</div><Link href={"/shop?view=products&maxPrice="+budget}>Browse matches →</Link>{size==="large"?<small>Listed starting prices; checkout not available.</small>:null}</InteractiveWidgetPanel>
}
export function SubstrateCalculatorWidget({size="large",indexDepth:profileDepth,options,initialSpeciesId=""}:{size?:WidgetSize;indexDepth?:string|null;initialSpeciesId?:string;options?:{id:string;name:string;depth:string}[]}={}){
 const [unit,setUnit]=useState<SubstrateUnit>("metric");
 const [speciesId,setSpeciesId]=useState(initialSpeciesId);
 const [custom,setCustom]=useState(false);
 const [speciesPicker,setSpeciesPicker]=useState(false);
 const [speciesQuery,setSpeciesQuery]=useState("");
 const [open,setOpen]=useState(false);
 const selectedSpecies=options?.find(option=>option.id===speciesId);
 const indexDepth=options ? selectedSpecies?.depth : profileDepth;
 const [dimensions,setDimensions]=useState<DimensionInput[]>(()=>["","",""].map(text=>({text,unit:"metric"})));
 useEffect(()=>{
  const load=()=>{try{setUnit(localStorage.getItem(SUBSTRATE_UNIT_KEY)==="imperial"?"imperial":"metric")}catch{}};
  load();
  const sync=(event:StorageEvent)=>{if(event.key===SUBSTRATE_UNIT_KEY||event.key===null)load()};
  const localSync=(event:Event)=>{const next=(event as CustomEvent<SubstrateUnit>).detail;if(next==="metric"||next==="imperial")setUnit(next)};
  window.addEventListener("storage",sync);
  window.addEventListener(SUBSTRATE_UNIT_KEY,localSync);
  return()=>{window.removeEventListener("storage",sync);window.removeEventListener(SUBSTRATE_UNIT_KEY,localSync)};
 },[]);
 function changeUnit(){
  const next=unit==="metric"?"imperial":"metric";
  setUnit(next);
  try{localStorage.setItem(SUBSTRATE_UNIT_KEY,next)}catch{}
  window.dispatchEvent(new CustomEvent(SUBSTRATE_UNIT_KEY,{detail:next}));
 }
 const metric=unit==="metric",symbol=metric?"cm":"in";
 const litres=substrateLitres(dimensions);
 const plannedDepths=indexDepths(indexDepth||"");
 const volumes=plannedDepths.map(depth=>substrateLitres([dimensions[0],dimensions[1],depth]));
 const useRange=!custom && volumes.length>0;
 const result=useRange
  ? volumes.every(volume=>volume!==null)?substrateResultRange(volumes as number[],unit):null
  : litres===null?null:substrateResult(litres,unit);
 const depthLabel=plannedDepths.map(depth=>Number(dimensionDisplay(depth,unit)).toLocaleString("en-CA",{maximumFractionDigits:2})).join("–")+" "+symbol;
 const unitToggle=<button className={calc.unitToggle} type="button" aria-label={metric?"Switch to imperial (inches)":"Switch to metric (centimetres)"} onClick={changeUnit}><span data-active={metric}>cm</span><span aria-hidden="true">/</span><span data-active={!metric}>in</span></button>;
 const fields=<div className={calc.dimensions} data-custom={!useRange}>{(useRange?["Length","Width"]:["Length","Width","Depth"]).map((label,index)=><label key={label}>{label} ({symbol})<input aria-label={(index===2?"Substrate depth":"Inside "+label.toLowerCase())+" ("+symbol+")"} type="number" min="0" max={metric?1000:1000/CM_PER_INCH} step="any" inputMode="decimal" placeholder="—" value={dimensionDisplay(dimensions[index],unit)} onChange={e=>{const text=e.target.value;setDimensions(previous=>previous.map((value,i)=>i===index?{text,unit}:value))}}/></label>)}</div>;
 const matchingSpecies=(options||[]).filter(option=>option.name.toLocaleLowerCase().includes(speciesQuery.trim().toLocaleLowerCase()));
 function chooseSpecies(id:string){setSpeciesId(id);setCustom(false);setSpeciesPicker(false);setSpeciesQuery("");setDimensions(previous=>[previous[0],previous[1],{text:"",unit}])}
 const form=<div className={calc.form}>
  {options&&<div className={calc.species}><span>Species</span><button type="button" className={calc.speciesTrigger} aria-expanded={speciesPicker} onClick={()=>{setSpeciesPicker(!speciesPicker);setSpeciesQuery("")}}><span>{selectedSpecies?.name||"Custom substrate depth"}</span><PodscapeLineIcon name="search"/></button>{speciesPicker?<div className={calc.speciesChoices}>
   <input type="search" aria-label="Search calculator species" placeholder="Search species…" value={speciesQuery} onChange={e=>setSpeciesQuery(e.target.value)} autoComplete="off"/>
   <div role="group" aria-label="Choose substrate species" className={calc.speciesResults}><button type="button" aria-pressed={!speciesId} onClick={()=>chooseSpecies("")}>Custom substrate depth</button>{matchingSpecies.map(option=><button key={option.id} type="button" aria-pressed={speciesId===option.id} onClick={()=>chooseSpecies(option.id)}>{option.name}</button>)}{!matchingSpecies.length?<small>No matching species.</small>:null}</div>
  </div>:null}</div>}
  <div className={calc.depthRow}>
   <small>{useRange?"Index depth: "+depthLabel:plannedDepths.length?"Custom depth":speciesId||indexDepth?"No exact Index depth · enter your own":"Enter your own depth"}</small>
   {plannedDepths.length>0?<button type="button" className={calc.depthChoice} onClick={()=>setCustom(!custom)}>{custom?"Use Index depth":"Custom depth"}</button>:null}
  </div>
  {fields}
  <output className={calc.output} aria-live="polite"><span>Substrate needed</span><strong>{result??"—"}</strong></output>
 </div>;
 return <>
  <section className={calc.card} data-tool-size={size} aria-label="Substrate Calculator">
   <header><h2>Substrate Calculator</h2>{size==="large"?unitToggle:<PodscapeLineIcon name="jar"/>}</header>
   {size==="large"?form:<div className={calc.compact}>
    <div className={calc.readout}><strong aria-live="polite">{result??(size==="medium"?"—":"Estimate volume")}</strong><small>{result?(selectedSpecies?.name||"Custom depth"):size==="medium"?"Substrate needed":"Species & bin dimensions"}</small></div>
    <button type="button" className={calc.open} onClick={()=>setOpen(true)} aria-label="Open substrate calculator">{result?"Edit":"Calculate"}<PodscapeLineIcon name="arrow-right"/></button>
   </div>}
  </section>
  {open&&size!=="large"?<FocusedColonySheet title="Substrate Calculator" onClose={()=>setOpen(false)} disabled={false} dirty={false} saving={false} footer={<button type="button" data-ps-action="primary" className={calc.done} onClick={()=>setOpen(false)}>Done</button>}>
   <div className={calc.sheetForm}><div className={calc.sheetUnits}><span>Inside bin measurements</span>{unitToggle}</div>{form}{indexDepth&&!plannedDepths.length?<p className={calc.indexNote}>Index guidance: {indexDepth}</p>:null}</div>
  </FocusedColonySheet>:null}
 </>
}
export function MilestoneWidget({summary,size}:{summary:{isopods:number|null;springtails:number|null;bins:number|null;keepers:number|null};size:WidgetSize}){
 const [notice,setNotice]=useState("");
 const known=summary.isopods!==null&&summary.springtails!==null&&summary.bins!==null;
 const total=known?(summary.isopods??0)+(summary.springtails??0):null;
 const message=known?"PodScape community milestone: "+total!.toLocaleString("en-CA")+" recorded organisms across "+summary.bins+" active bins ("+summary.isopods+" isopods and "+summary.springtails+" springtails). Keeper-entered estimates, including owner and test records.":"";
 return <InteractiveWidgetPanel title="Share a Milestone" icon="community"><div className={styles.body}><strong className={styles.result}>{total?.toLocaleString("en-CA")??"—"}</strong><small>Recorded organisms</small>{size==="large"?<small>{message||"Aggregate counts currently unavailable."}</small>:null}</div><button type="button" disabled={!known} onClick={async()=>{try{await navigator.clipboard.writeText(message);setNotice("Copied!")}catch{setNotice("Could not copy. Open Analytics.")}}}>{notice==="Copied!"?"Copied!":"Copy milestone"}</button>{notice&&notice!=="Copied!"?<small role="status">{notice}</small>:null}</InteractiveWidgetPanel>
}

export function ColonyWatchWidget({bins,scope,size}:{bins:{id:string;displayName:string;quantity:number;breeding:string;status:string}[];scope:string;size:WidgetSize}){
 const key="podscape-colony-watch-v1:"+scope;
 const [id,setId]=useState("");
 useEffect(()=>{try{setId(localStorage.getItem(key)||"")}catch{}},[key]);
 const bin=bins.find(b=>b.id===id);
 return <InteractiveWidgetPanel title="Colony Watch" icon="jar"><select aria-label="Colony to monitor" value={bin?.id||""} onChange={e=>{setId(e.target.value);try{localStorage.setItem(key,e.target.value)}catch{}}}><option value="">Choose colony</option>{bins.map(b=><option key={b.id} value={b.id}>{b.displayName}</option>)}</select><div className={styles.body}>{bin?<><strong className={styles.result}>{bin.quantity.toLocaleString("en-CA")}</strong><small>Recorded population</small>{size==="large"?<small>Recorded status: {bin.status||"Unknown"} · Breeding: {bin.breeding||"Unknown"}</small>:null}</>:<small>{bins.length?"Choose a colony to keep in view.":"No active colonies yet."}</small>}</div>{bin?<Link href={"/keeper/"+bin.id}>Open colony →</Link>:null}</InteractiveWidgetPanel>
}
export function SpeciesPhotoWidget({photos,size}:{photos:{id:string;title:string;image:string;href:string}[];size:WidgetSize}){
 const [index,setIndex]=useState(0);
 const photo=photos.length?photos[index%photos.length]:null;
 return <InteractiveWidgetPanel title="Species Photo Showcase" icon="camera">{photo?<><div className={styles.photo}><img src={photo.image} alt={photo.title} loading="lazy"/></div><strong className={styles.headline}>{photo.title}</strong><div className={styles.actions}><button type="button" onClick={()=>setIndex(i=>i+1)} disabled={photos.length<2}>Next</button><Link href={photo.href}>View →</Link></div>{size==="large"?<small>Published catalogue photography · {index%photos.length+1} of {photos.length}</small>:null}</>:<small>No published species photos available.</small>}</InteractiveWidgetPanel>
}
export function RegistrationTrendWidget({days,total,size}:{days:{day:string;count:number}[];total:number|null;size:WidgetSize}){
 const max=Math.max(1,...days.map(day=>day.count));
 return <InteractiveWidgetPanel title="Registration Trend" icon="community"><strong className={styles.result}>{total===null?"—":total.toLocaleString("en-CA")}</strong><small>New accounts · last 7 days (rolling)</small>{total!==null?<div className={styles.trend} role="img" aria-label={days.map(d=>d.day+": "+d.count).join(", ")}>{days.map(d=><div key={d.day} title={d.day+": "+d.count}><span style={{height:d.count===0?"0px":Math.max(3,d.count/max*100)+"%",visibility:d.count===0?"hidden":undefined}}/><small>{d.day.slice(-2)}</small></div>)}</div>:<small>Registration data unavailable.</small>}{size==="large"?<small>Bars show calendar days in UTC, including today.</small>:null}<Link href="/account/owner-tools/analytics">Analytics →</Link></InteractiveWidgetPanel>
}
export function CategoryBrowseWidget({categories,size}:{categories:{name:string;count:number;href:string}[];size:WidgetSize}){
 const [selected,setSelected]=useState("");
 const item=categories.find(c=>c.name===selected)||categories[0];
 return <InteractiveWidgetPanel title="Shop Categories" icon="grid"><select aria-label="Product category" value={item?.name||""} onChange={e=>setSelected(e.target.value)}>{categories.map(c=><option key={c.name}>{c.name}</option>)}</select><div className={styles.body}><strong className={styles.result}>{item?.count??0}</strong><small>Published listings</small></div>{item?<Link href={item.href}>Browse category →</Link>:null}{size==="large"?<small>{categories.length} catalogue categories</small>:null}</InteractiveWidgetPanel>
}
