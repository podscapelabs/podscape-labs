"use client";
import {useState} from "react";
import type {SpeciesRecord} from "@/data/species";
import {identificationCoverage,identificationResearchPrompt} from "@/lib/species-identification-research";
import {parseIdentificationImport} from "@/lib/species-identification-import";
import {applicableIdentificationFields,mergeIdentification} from "@/lib/species-identification";
import {saveSpeciesIdentification} from "@/app/admin/species/actions";
import styles from "@/app/admin/species/ledger-desk.module.css";

export function SpeciesIdentificationResearch({record}:{record:Pick<SpeciesRecord,"id"|"commonName"|"scientificName"|"morph"|"organismGroup"|"identification">}){
 const group=record.organismGroup==="springtail"?"springtail":"isopod";
 const coverage=identificationCoverage(group,record.identification);
 const [missing,setMissing]=useState(true);
 const [source,setSource]=useState("");
 const [replace,setReplace]=useState(false);
 const [notice,setNotice]=useState("");
 const parsed=source.trim()?parseIdentificationImport(source,record.id,group):null;
 const merged=parsed?.data?mergeIdentification(record.identification,parsed.data,replace):null;
 const changed=merged?applicableIdentificationFields(group).filter(f=>JSON.stringify(merged.claims[f.key])!==JSON.stringify(record.identification?.claims[f.key])):[];
 return <details className={styles.optionalSection}>
 <summary>Identification research · {coverage.supported} recorded · {coverage.missing} remaining</summary>
 <p>{coverage.unsupported} researched but unsupported. Existing care and pricing are unaffected.</p>
 <label>Research mode <select value={missing?"missing":"all"} onChange={e=>setMissing(e.target.value==="missing")}><option value="missing">Missing identification</option><option value="all">Complete identification</option></select></label>
 <button type="button" className="button button-outline" onClick={async()=>{const prompt=identificationResearchPrompt(record,missing);try{await navigator.clipboard.writeText(prompt);setNotice("Prompt copied.")}catch{setNotice(prompt)}}}>Copy identification prompt</button>
 {notice?<p role="status" style={{whiteSpace:"pre-wrap"}}>{notice}</p>:null}
 <form action={saveSpeciesIdentification} onSubmit={e=>{if(!changed.length||parsed?.error)e.preventDefault()}}>
 <input type="hidden" name="id" value={record.id}/>
 <input type="hidden" name="identificationMode" value={replace?"replace":"empty"}/>
 <label>Identification JSON<textarea name="identificationJson" rows={5} value={source} onChange={e=>setSource(e.target.value)} spellCheck={false}/></label>
 <button type="button" onClick={()=>setSource("")}>Clear</button>
 <label><input type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)}/> Replace supported values (review first)</label>
 {parsed?.error?<p role="alert">{parsed.error}</p>:null}
 {parsed?.warnings.length?<details><summary>{parsed.warnings.length} rejected characteristics</summary>{parsed.warnings.map((w,i)=><p key={i}>{w}</p>)}</details>:null}
 {changed.length?<details open><summary>{changed.length} changes ready</summary>{changed.map(f=><div key={f.key}><strong>{f.label}</strong><p>{JSON.stringify(merged?.claims[f.key])}</p></div>)}</details>:null}
 <button type="submit" className="button button-primary" disabled={!changed.length||!!parsed?.error}>Save identification</button>
 </form>
 <details><summary>Existing identification evidence</summary>{applicableIdentificationFields(group).map(f=><div key={f.key}><strong>{f.label}</strong><p>{record.identification?.claims[f.key]?JSON.stringify(record.identification.claims[f.key]):"Not researched"}</p></div>)}</details>
 </details>;
}
