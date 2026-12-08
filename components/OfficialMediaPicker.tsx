"use client";
import {useState} from "react";
export type MediaOption={url:string;label:string;positionX?:number;positionY?:number;zoom?:number};
export function OfficialMediaPicker({photos,value,onChange}:{photos:MediaOption[];value?:string;onChange?:(url:string)=>void}){
 const [query,setQuery]=useState("");
 const [local,setLocal]=useState("");
 const [limit,setLimit]=useState(24);
 const selected=value??local;
 const matches=photos.filter(p=>p.label.toLowerCase().includes(query.trim().toLowerCase()));
 function choose(url:string){setLocal(url);onChange?.(url);}
 return <details style={{marginBlock:12}}>
 <summary>Choose existing PodScape photo {selected?" · Selected":""}</summary>
 <input type="hidden" name="sharedPhoto" value={selected}/>
 <label><span>Search official photos</span><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(24);}} placeholder="Species or product name"/></label>
 <button type="button" onClick={()=>choose("")}>Keep current / automatic photo</button>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(95px,1fr))",gap:8,marginTop:8}}>
 {matches.slice(0,limit).map(p=><button key={p.url} type="button" aria-pressed={selected===p.url} onClick={()=>choose(p.url)} style={{padding:4,border:selected===p.url?"2px solid currentColor":"1px solid transparent",borderRadius:8,minWidth:0}}>
 <img src={p.url} alt="" loading="lazy" decoding="async" style={{width:"100%",aspectRatio:"1",objectFit:"cover",objectPosition:(p.positionX??50)+"% "+(p.positionY??50)+"%",borderRadius:5}}/>
 <span style={{display:"block",overflowWrap:"anywhere",fontSize:12}}>{p.label}</span></button>)}
 </div>
 {!matches.length&&<p>No matching official photographs.</p>}
 {matches.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+24)}>Show more photographs</button>}
 </details>;
}
