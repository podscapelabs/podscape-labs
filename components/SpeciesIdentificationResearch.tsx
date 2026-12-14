"use client";
import {useState,useEffect,useRef} from "react";
import type {SpeciesRecord} from "@/data/species";
import {identificationCoverage,identificationResearchPrompt} from "@/lib/species-identification-research";
import {parseIdentificationImport} from "@/lib/species-identification-import";
import {applicableIdentificationFields,mergeIdentification,type IdentificationClaim} from "@/lib/species-identification";
import {saveSpeciesIdentification} from "@/app/admin/species/actions";
import styles from "@/app/admin/species/ledger-desk.module.css";

export function EvidencePreview({claim}:{claim?:IdentificationClaim}){
 if(!claim)return <p>Not researched</p>;
 if(claim.status==="unsupported")return <><p>Researched · unsupported</p><p>{claim.reason}</p></>;
 const value=claim.value;
 return <><p><strong>{Array.isArray(value)?value.join(", "):typeof value==="object"?value.min+"–"+value.max+" mm":value}</strong> · {claim.evidence.scope}</p><details><summary>Evidence · {claim.evidence.sources.length} sources</summary><p>{claim.evidence.notes}</p>{claim.evidence.sources.map((url,i)=><p key={i}><a href={url} target="_blank" rel="noreferrer">Source {i+1}</a></p>)}</details></>;
}
export function SpeciesIdentificationResearch({record}:{record:Pick<SpeciesRecord,"id"|"commonName"|"scientificName"|"morph"|"organismGroup"|"identification">}){
 const group=record.organismGroup==="springtail"?"springtail":"isopod";
 const coverage=identificationCoverage(group,record.identification);
 const [missing,setMissing]=useState(true);
 const [source,setSource]=useState("");
 const panel=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const receive=(event:Event)=>{const value=(event as CustomEvent<string>).detail;if(typeof value!=="string")return;setSource(value);setNotice("Combined research loaded for review.");if(panel.current)panel.current.open=true;};window.addEventListener("podscape-combined-identification",receive);return()=>window.removeEventListener("podscape-combined-identification",receive)},[]);
 const [replace,setReplace]=useState(false);
 const [notice,setNotice]=useState("");
 const parsed=source.trim()?parseIdentificationImport(source,record.id,group):null;
 const merged=parsed?.data?mergeIdentification(record.identification,parsed.data,replace):null;
 const changed=merged?applicableIdentificationFields(group).filter(f=>JSON.stringify(merged.claims[f.key])!==JSON.stringify(record.identification?.claims[f.key])):[];
 return <details ref={panel} className={styles.optionalSection}>
 <summary>Identification research · {coverage.supported} recorded · {coverage.missing} remaining</summary>
 <p>{coverage.supported} supported · {coverage.unsupported} researched but unsupported · {coverage.missing} not researched.</p><p>Existing descriptions can suggest matches without changing verified characteristics. Care and pricing are unaffected.</p>
 <label>Research mode <select value={missing?"missing":"all"} onChange={e=>setMissing(e.target.value==="missing")}><option value="missing">Missing identification</option><option value="all">Complete identification</option></select></label>
 <button type="button" className="button button-outline" onClick={async()=>{const prompt=identificationResearchPrompt(record,missing);try{await navigator.clipboard.writeText(prompt);setNotice("Prompt copied.")}catch{setNotice(prompt)}}}>Copy identification prompt</button>
 {notice?<p role="status" style={{whiteSpace:"pre-wrap"}}>{notice}</p>:null}
 <form action={saveSpeciesIdentification} onSubmit={e=>{if(!changed.length||parsed?.error)e.preventDefault()}}>
 <input type="hidden" name="id" value={record.id}/>
 <input type="hidden" name="identificationMode" value={replace?"replace":"empty"}/>
 <label>Identification JSON<textarea name="identificationJson" rows={5} value={source} onChange={e=>setSource(e.target.value)} spellCheck={false}/></label>
 <button type="button" onClick={()=>{setSource("");setNotice("")}}>Clear</button>
 <label><input type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)}/> Replace supported values (review first)</label>
 {parsed?.error?<p role="alert">{parsed.error}</p>:null}
 {parsed?.warnings.length?<details><summary>{parsed.warnings.length} rejected characteristics</summary>{parsed.warnings.map((w,i)=><p key={i}>{w}</p>)}</details>:null}
 {changed.length?<details open><summary>{changed.length} changes ready</summary>{changed.map(f=><div key={f.key}><strong>{f.label}</strong><EvidencePreview claim={merged?.claims[f.key]}/></div>)}</details>:null}
 <button type="submit" className="button button-primary" disabled={!changed.length||!!parsed?.error}>Save identification</button>
 </form>
 <details><summary>Existing identification evidence</summary>{applicableIdentificationFields(group).map(f=><div key={f.key}><strong>{f.label}</strong><EvidencePreview claim={record.identification?.claims[f.key]}/></div>)}</details>
 </details>;
}
