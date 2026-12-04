"use client";
import {useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import type {WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
type Choice={id:string;title:string;href:string;detail?:string;group?:string};
function Panel({title,icon,children}:{title:string;icon:PodscapeIconName;children:ReactNode}){
 return <section className={styles.panel} aria-label={title}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header>{children}</section>;
}
export function DiscoveryWidget({title,icon,choices,size,action="Explore"}:{title:string;icon:PodscapeIconName;choices:Choice[];size:WidgetSize;action?:string}){
 const [selected,setSelected]=useState(""),[group,setGroup]=useState("");
 const groups=[...new Set(choices.map(item=>item.group).filter((g):g is string=>Boolean(g)))];
 const eligible=choices.filter(item=>size!=="large"||!group||item.group===group);
 const item=eligible.find(item=>item.id===selected)||eligible[0];
 function shuffle(){const others=eligible.filter(next=>next.id!==item?.id);if(others.length)setSelected(others[Math.floor(Math.random()*others.length)].id)}
 return <Panel title={title} icon={icon}>{size==="large"&&groups.length>1?<select aria-label={title+" category"} value={group} onChange={e=>{setGroup(e.target.value);setSelected("")}}><option value="">All categories</option>{groups.map(g=><option key={g}>{g}</option>)}</select>:null}<div className={styles.body} aria-live="polite">{item?<><strong className={styles.headline}>{item.title}</strong>{size==="large"&&item.detail?<small>{item.detail}</small>:null}</>:<small>No matching entries yet.</small>}</div><div className={styles.actions}><button type="button" onClick={shuffle} disabled={eligible.length<2}>Shuffle</button>{item?<Link href={item.href}>{action} →</Link>:null}</div></Panel>
}
export function QuickBinWidget({bins,onOpen,size}:{bins:{id:string;displayName:string;quantity:number}[];onOpen:(action:"care"|"notes"|"population",id:string)=>void;size:WidgetSize}){
 const [id,setId]=useState("");
 const selected=bins.find(b=>b.id===id);
 return <Panel title="Quick Bin Actions" icon="jar"><select aria-label="Select colony for quick actions" value={selected?.id||""} onChange={e=>setId(e.target.value)}><option value="">Choose a colony</option>{bins.map(bin=><option value={bin.id} key={bin.id}>{bin.displayName}</option>)}</select>{size==="large"&&selected?<small>{selected.quantity.toLocaleString("en-CA")} recorded · Choose an action to review and save.</small>:null}<div className={styles.actions}><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("care",selected.id)}>Care</button><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("notes",selected.id)}>Note</button><button type="button" disabled={!selected} onClick={()=>selected&&onOpen("population",selected.id)}>Count</button></div>{!bins.length?<Link href="/keeper/new">Add a bin →</Link>:null}</Panel>
}
type Task={id:string;title:string;done:boolean};
export function TodayPlanWidget({scope,size}:{scope:string;size:WidgetSize}){
 const key="podscape-today-plan-v1:"+scope;
 const [tasks,setTasks]=useState<Task[]>([]),[draft,setDraft]=useState(""),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{setReady(false);try{const raw=JSON.parse(localStorage.getItem(key)||"[]");setTasks(Array.isArray(raw)?raw.filter(t=>t&&typeof t.id==="string"&&typeof t.title==="string"&&typeof t.done==="boolean").slice(0,12):[])}catch{setTasks([])}setReady(true)},[key]);
 function save(next:Task[]){setTasks(next);try{localStorage.setItem(key,JSON.stringify(next));setNotice("")}catch{setNotice("Not saved on this device.")}}
 const remaining=tasks.filter(t=>!t.done);
 const shown=size==="large"?tasks:remaining.slice(0,1);
 return <Panel title="My To-do List" icon="note">{size==="large"?<small>Personal reminders · stored on this device, not care logs.</small>:null}<div className={styles.body}>{size==="large"||!shown.length?<small>{remaining.length} remaining · {tasks.filter(t=>t.done).length} done</small>:null}{shown.map(t=><div className={styles.task} key={t.id}><label><input type="checkbox" checked={t.done} disabled={!ready} onChange={e=>save(tasks.map(item=>item.id===t.id?{...item,done:e.target.checked}:item))}/><span title={t.title}>{t.title}</span></label>{size==="large"?<button type="button" aria-label={"Remove "+t.title} onClick={()=>save(tasks.filter(item=>item.id!==t.id))}>×</button>:null}</div>)}</div><form className={styles.actions} onSubmit={e=>{e.preventDefault();const title=draft.trim();if(ready&&title&&tasks.length<12){save([...tasks,{id:crypto.randomUUID(),title,done:false}]);setDraft("")}}}><input aria-label="New personal task" placeholder="Add task…" maxLength={80} value={draft} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={!ready||!draft.trim()||tasks.length>=12}>Add</button></form>{size==="large"&&tasks.some(t=>t.done)?<button type="button" onClick={()=>save(remaining)}>Clear completed</button>:null}{notice?<small role="status">{notice}</small>:null}{size==="large"&&tasks.length>=12?<small>12-task limit. Remove or clear completed tasks to add more.</small>:null}</Panel>
}
export function BudgetFinderWidget({products,size}:{products:{id:string;title:string;href:string;priceCents:number}[];size:WidgetSize}){
 const [budget,setBudget]=useState("25");
 const matches=products.filter(p=>p.priceCents<=Number(budget)*100).sort((a,b)=>a.priceCents-b.priceCents);
 return <Panel title="Budget Finder" icon="shop"><select aria-label="Maximum listed price in Canadian dollars" value={budget} onChange={e=>setBudget(e.target.value)}>{[10,25,50,100,250].map(n=><option value={n} key={n}>Up to C$ {n}</option>)}</select><div className={styles.body}><strong aria-live="polite">{matches.length} {matches.length===1?"listing":"listings"}</strong>{size==="large"?matches.slice(0,4).map(p=><Link key={p.id} href={p.href}>{p.title} · C$ {(p.priceCents/100).toFixed(2)}</Link>):null}</div><Link href={"/shop?view=products&maxPrice="+budget}>Browse matches →</Link>{size==="large"?<small>Listed starting prices; checkout not available.</small>:null}</Panel>
}
export function SubstrateCalculatorWidget(){
 const [length,setLength]=useState("30"),[width,setWidth]=useState("20"),[depth,setDepth]=useState("8");
 const valid=[length,width,depth].every(v=>v.trim()&&Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=1000);
 const litres=valid?Number(length)*Number(width)*Number(depth)/1000:null;
 return <Panel title="Substrate Calculator" icon="jar"><div className={styles.dimensions}>{[{label:"Length",value:length,set:setLength},{label:"Width",value:width,set:setWidth},{label:"Depth",value:depth,set:setDepth}].map(f=><label key={f.label}>{f.label} (cm)<input type="number" min="0.1" max="1000" step="0.1" inputMode="decimal" value={f.value} onChange={e=>f.set(e.target.value)}/></label>)}</div><strong className={styles.result} aria-live="polite">{litres===null?"Enter dimensions":litres.toLocaleString("en-CA",{maximumFractionDigits:2})+" L"}</strong><small>Rectangular internal dimensions × chosen substrate depth. Volume estimate, not a species-specific recommendation.</small></Panel>
}
export function MilestoneWidget({summary,size}:{summary:{isopods:number|null;springtails:number|null;bins:number|null;keepers:number|null};size:WidgetSize}){
 const [notice,setNotice]=useState("");
 const known=summary.isopods!==null&&summary.springtails!==null&&summary.bins!==null;
 const total=known?(summary.isopods??0)+(summary.springtails??0):null;
 const message=known?"PodScape community milestone: "+total!.toLocaleString("en-CA")+" recorded organisms across "+summary.bins+" active bins ("+summary.isopods+" isopods and "+summary.springtails+" springtails). Keeper-entered estimates, including owner and test records.":"";
 return <Panel title="Share a Milestone" icon="community"><div className={styles.body}><strong className={styles.result}>{total?.toLocaleString("en-CA")??"—"}</strong><small>Recorded organisms</small>{size==="large"?<small>{message||"Aggregate counts currently unavailable."}</small>:null}</div><button type="button" disabled={!known} onClick={async()=>{try{await navigator.clipboard.writeText(message);setNotice("Copied!")}catch{setNotice("Could not copy. Open Analytics.")}}}>{notice==="Copied!"?"Copied!":"Copy milestone"}</button>{notice&&notice!=="Copied!"?<small role="status">{notice}</small>:null}</Panel>
}
