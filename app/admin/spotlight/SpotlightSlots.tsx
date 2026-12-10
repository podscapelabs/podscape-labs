"use client";
import {useState} from "react";
import styles from "./spotlight.module.css";
type Option={href:string;title:string;label:string};
export function SpotlightSlots({options,selected}:{options:Option[];selected:string[]}){
 const [query,setQuery]=useState("");
 const [slots,setSlots]=useState(()=>Array.from({length:5},(_,i)=>selected[i]||""));
 const q=query.trim().toLowerCase();
 return <><label className={styles.search}>Search highlights<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Species, vendors, guides, cards…"/></label>
 {slots.map((value,i)=>{const visible=options.filter(o=>o.href===value||(!slots.includes(o.href)&&(!q||(o.title+" "+o.label).toLowerCase().includes(q))));return <label className={styles.slot} key={i}><span className={styles.number}>{String(i+1).padStart(2,"0")}</span><span className={styles.slotBody}><strong>Highlight {i+1}</strong><select name={"slot"+(i+1)} value={value} onChange={e=>setSlots(old=>old.map((v,n)=>n===i?e.target.value:v))}><option value="">Not used</option>{value&&!options.some(o=>o.href===value)?<option value={value}>Unavailable · choose replacement</option>:null}{visible.map(o=><option value={o.href} key={o.href}>{o.label} · {o.title}</option>)}</select></span></label>})}</>
}
