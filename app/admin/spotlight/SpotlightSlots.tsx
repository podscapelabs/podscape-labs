"use client";
import {memoPrefix} from "@/lib/spotlight-memo";
import {useState} from "react";
import styles from "./spotlight.module.css";
type Option={href:string;title:string;label:string};
export function SpotlightSlots({options,selected}:{options:Option[];selected:string[]}){
 const [query,setQuery]=useState("");
 const [slots,setSlots]=useState(()=>Array.from({length:5},(_,i)=>selected[i]||""));
 const q=query.trim().toLowerCase();
 return <><label className={styles.search}>Search highlights<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Species, vendors, guides, cards…"/></label>
 {slots.map((value,i)=>{const visible=options.filter(o=>o.href===value||(!slots.includes(o.href)&&(!q||(o.title+" "+o.label).toLowerCase().includes(q))));const isMemo=value.startsWith(memoPrefix);
 let fields=["",""];
 if(isMemo){try{const parsed=JSON.parse(value.slice(memoPrefix.length));if(Array.isArray(parsed)&&parsed.every(v=>typeof v==="string"))fields=parsed}catch{}}
 const change=(next:string)=>setSlots(old=>old.map((v,n)=>n===i?next:v));
 return <div className={styles.slot} key={i}><span className={styles.number}>{String(i+1).padStart(2,"0")}</span><span className={styles.slotBody}><strong>Highlight {i+1}</strong><input type="hidden" name={"slot"+(i+1)} value={value}/><select aria-label={"Highlight "+(i+1)} value={isMemo?"memo":value} onChange={e=>change(e.target.value==="memo"?memoPrefix+JSON.stringify(["",""]):e.target.value)}><option value="">Not used</option><option value="memo">Write a memo</option>{value&&!isMemo&&!options.some(o=>o.href===value)?<option value={value}>Unavailable · choose replacement</option>:null}{visible.map(o=><option value={o.href} key={o.href}>{o.label} · {o.title}</option>)}</select>{isMemo&&<><label>Headline<input required maxLength={80} value={fields[0]} onChange={e=>change(memoPrefix+JSON.stringify([e.target.value,fields[1]]))}/></label><label>Announcement<textarea required maxLength={280} value={fields[1]} onChange={e=>change(memoPrefix+JSON.stringify([fields[0],e.target.value]))}/></label></>}</span></div>})}</>
}
