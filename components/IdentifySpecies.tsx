"use client";
import {useState} from "react";
import Link from "next/link";
import {PortalShell} from "./PortalShell";
import styles from "./IdentifySpecies.module.css";
import shellStyles from "./PortalShell.module.css";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {applicableIdentificationFields,type IdentificationGroup,type IdentificationData,type IdentificationKey} from "@/lib/species-identification";
import {rankIdentification,type IdentificationObservation} from "@/lib/species-identification-match";
type Candidate={id:string;slug:string;name:string;scientificName:string;image:string|null;organismGroup?:IdentificationGroup;identification?:IdentificationData};
export function IdentifySpecies({records}:{records:Candidate[]}){
 const [group,setGroup]=useState<IdentificationGroup>("isopod");
 const [observations,setObservations]=useState<IdentificationObservation>({});
 const [size,setSize]=useState("");
 const [description,setDescription]=useState("");
 const [advanced,setAdvanced]=useState(false);
 const fields=applicableIdentificationFields(group).filter(f=>f.kind!=="text"&&f.kind!=="range");
 const mm=Number(size);
 const query={...observations,...(size.trim()&&Number.isFinite(mm)&&mm>0?{adultLengthMm:{min:mm,max:mm}}:{})};
 const results=rankIdentification(records,group,query);
 const set=(key:IdentificationKey,value:string|string[])=>setObservations(old=>{const next={...old};if(value.length)next[key]=value;else delete next[key];return next});
 return <section className={"v2-container "+styles.page}>
 <PortalShell title="Identify Species" icon="search" description="Describe what you see. Skip anything you are unsure about." actions={<Link href="/ledger">Index</Link>} shortcuts={null} search={<form className={shellStyles.searchField} onSubmit={e=>{e.preventDefault();const words=description.toLowerCase().replace(/gray/g,"grey");const next:IdentificationObservation={};for(const f of fields){if(f.key!=="primaryColours"&&f.key!=="patterns")continue;const found=f.options.filter(v=>new RegExp("\\b"+v+"\\b").test(words)||(v==="spotted"&&/\\bspots\\b/.test(words))||(v==="striped"&&/\\bstripes\\b/.test(words))||(v==="banded"&&/\\bbands\\b/.test(words)));if(found.length)next[f.key]=f.key==="primaryColours"?found.slice(0,1):[...found];if(f.key==="primaryColours"&&found.length>1){const ordered=[...found].sort((a,b)=>words.indexOf(a)-words.indexOf(b));next.primaryColours=ordered.slice(0,1);next.secondaryColours=ordered.slice(1)}}setObservations(old=>({...old,...next}))}}><PodscapeLineIcon name="search"/><input type="search" aria-label="Describe specimen" placeholder="Black with yellow spots…" value={description} onChange={e=>setDescription(e.target.value)}/><button aria-label="Apply description" type="submit"><PodscapeLineIcon name="arrow-right"/></button></form>}/>
 <div className={styles.layout}><div className={styles.panel}>
 <label>Organism group <select value={group} onChange={e=>{setGroup(e.target.value as IdentificationGroup);setObservations({});setSize("")}}><option value="isopod">Isopod</option><option value="springtail">Springtail</option></select></label>
 {fields.filter(f=>advanced||["conglobation","primaryColours","secondaryColours","patterns","bodyShape"].includes(f.key)).map(f=><fieldset key={f.key}><legend>{f.label}</legend>{f.kind==="single"?<select aria-label={f.label} value={String(observations[f.key]||"")} onChange={e=>set(f.key,e.target.value)}><option value="">Not sure</option>{f.options.map(v=><option key={v} value={v}>{v}</option>)}</select>:<div className={styles.chips}>{f.options.map(v=>{const selected=Array.isArray(observations[f.key])?observations[f.key] as string[]:[];return <button type="button" className={styles.chip} aria-pressed={selected.includes(v)} key={v} onClick={()=>set(f.key,selected.includes(v)?selected.filter(x=>x!==v):[...selected,v])}>{selected.includes(v)?"✓ ":""}{v}</button>})}</div>}</fieldset>)}
 <label>Approximate adult length (mm) <input type="number" min="0.1" step="any" value={size} onChange={e=>setSize(e.target.value)} /></label>
 <button type="button" onClick={()=>setAdvanced(v=>!v)}>{advanced?"Hide advanced characteristics":"More characteristics"}</button> <button type="button" onClick={()=>{setObservations({});setSize("")}}>Clear observations</button>
 </div><div className={styles.results}><h2>Potential matches</h2><p>Matches are suggestions, not confirmed identifications. Unresearched characteristics are not counted as conflicts.</p>
 {!Object.keys(query).length?<p>Select a characteristic to begin.</p>:!results.length?<p>No evidence-backed matches yet. Try fewer characteristics or check the Index; identification research is still growing.</p>:results.slice(0,30).map(({record,matches,conflicts,unknown})=><article key={record.id} className={styles.result}>{record.image?<img src={record.image} alt={record.name} loading="lazy" />:null}<div><Link href={"/ledger/"+record.slug}><strong>{record.name}</strong></Link><p><em>{record.scientificName}</em></p><small>{matches.length} matching · {conflicts.length} conflicting · {unknown.length} unknown</small><p>Matches: {matches.join(", ")}{conflicts.length?"; conflicts: "+conflicts.join(", "):""}</p></div></article>)}
 </div></div>
 </section>
}
