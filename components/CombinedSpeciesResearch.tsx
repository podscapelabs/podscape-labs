"use client";
import {loadResearchSession,saveResearchSession} from "@/app/admin/species/research-session-actions";
import {identificationCoverage,identificationResearchPrompt} from "@/lib/species-identification-research";
import {reviewSpeciesResearch,researchReviewDigest} from "@/lib/combined-species-review";
import {saveCombinedResearch} from "@/app/admin/species/combined-research-action";
import {EvidencePreview} from "@/components/SpeciesIdentificationResearch";
import type {SpeciesRecord} from "@/data/species";
import {useRouter} from "next/navigation";
import type {IdentificationData,IdentificationGroup} from "@/lib/species-identification";
import {useState} from "react";
import {IMPORT_RESEARCH_PROMPT} from "@/lib/species-quick-import";
import {MARKET_PROMPT} from "@/lib/market-quick-import";
import styles from "@/app/admin/species/ledger-desk.module.css";
type Identity={id:string;commonName:string;scientificName:string;morph:string;organismGroup?:IdentificationGroup;identification?:IdentificationData};
export function CombinedSpeciesResearch({record,identity,marketEnabled,vendors=[],missingFields=[],regionalCoverage=[]}:{record:SpeciesRecord;identity:Identity;marketEnabled:boolean;missingFields?:string[];regionalCoverage?:{country:string;vendors:number;listings:number}[];vendors?:{name:string;country:string;feed_url:string}[]}){
 const [raw,setRaw]=useState(""),[notice,setNotice]=useState("");
 const [revision,setRevision]=useState<number|null>(null),[busy,setBusy]=useState(false);
 async function cloud(load:boolean){setBusy(true);try{if(load){const saved=await loadResearchSession("combined",identity.id);if(saved&&raw&&raw!==saved.raw_input&&!window.confirm("Replace current research with cloud draft?"))return;setRevision(saved?.revision??0);if(saved){setRaw(saved.raw_input);setSnapshot(null);setConfirmed(false);}setNotice(saved?"Cloud draft loaded.":"No cloud draft yet.");}else{let rev=revision;if(rev===null){const saved=await loadResearchSession("combined",identity.id);if(saved){setNotice("Load the existing cloud draft before saving.");return}rev=0}setRevision(await saveResearchSession("combined",identity.id,raw,rev));setNotice("Cloud draft saved.");}}catch{setNotice("Cloud operation failed or a newer draft exists. Keep a copy of your current research.")}finally{setBusy(false)}}
 const [mode,setMode]=useState("complete");
 const careRequested=mode!=="market"&&(mode!=="missing"||missingFields.length>0),marketRequested=marketEnabled&&mode!=="care"&&(mode!=="missing"||regionalCoverage.length===0||regionalCoverage.some(r=>r.vendors<5)),objective=mode==="missing"?"missing":"complete";
 const group=identity.organismGroup==="springtail"?"springtail":"isopod";
 const coverage=identificationCoverage(group,identity.identification);
 const identificationRequested=mode!=="market"&&(mode!=="missing"||coverage.missing>0);
 const identificationPrompt=identificationResearchPrompt(identity,mode==="missing").replace("Do not output care, pricing, photos, publication status or other existing fields. Return valid JSON only.","Place the identification research envelope in the outer identification section.");
 const prompt=(careRequested?IMPORT_RESEARCH_PROMPT:"")+"\n\n"+(marketEnabled&&marketRequested?MARKET_PROMPT:"")+(identificationRequested?"\n\n"+identificationPrompt:"")+"\nCurrent regional coverage (prioritize weak and missing markets, but continue discovering all verified offers): "+JSON.stringify(regionalCoverage)+"\nMissing or unconfirmed fields: "+JSON.stringify(missingFields)+"\nWhen objective is missing, prioritize these fields and omit already recorded fields unless correcting documented errors. Preserve exact identity.\nResearch objective: "+objective+". Only return requested sections: "+[careRequested?"care":"",identificationRequested?"identification":"",marketEnabled&&marketRequested?"market":""].filter(Boolean).join(", ")+"\nExact Index identity: "+JSON.stringify(identity)+"\nVendor discovery leads: "+JSON.stringify(vendors)+"\nReturn ONE JSON object with speciesId matching the supplied id, care containing the species profile object, and market containing the complete market schemaVersion/species object. The identification section must contain {speciesId,organismGroup,identification:{version:1,claims:{...}}} as specified above. Any section may be omitted when not requested or unsupported. In care.evidenceNotes identify each applicable field researched but unsupported, using one line per field in the exact format Unsupported: fieldName — reason. Distinguish not applicable from not researched. Do not fill unsupported fields. For market research, exhaust discovery across every supported country; search local-language synonyms and independent vendors beyond the minimum targets. Record country-specific gaps and distinguish unavailable evidence from unsearched markets. Flag conflicting claims, uncertain morph identity, stale or cached prices and ambiguous quantities; omit unsupported values rather than guessing. Do not invent evidence. These outer wrapper instructions override separate output formatting instructions.";
 const router = useRouter();
 const [replace,setReplace] = useState(false);
 const [confirmed,setConfirmed] = useState(false);
 const [snapshot,setSnapshot] = useState<{version:string;raw:string;replace:boolean;result:ReturnType<typeof reviewSpeciesResearch>} | null>(null);
 const review = snapshot?.raw === raw && snapshot.version === record.updatedAt && snapshot.replace === replace ? snapshot.result : null;
 function validate() {
   setConfirmed(false);
   try {
     const result = reviewSpeciesResearch(raw,record,replace);
     setSnapshot({version:record.updatedAt,raw,replace,result});
     setNotice("");
   } catch (error) {
     setSnapshot(null);
     setNotice(error instanceof Error ? error.message : "Invalid research JSON.");
   }
 }
 async function save() {
   if (!review || !snapshot || !confirmed || busy) return;
   setBusy(true);
   try {
     const result = await saveCombinedResearch(record.id,snapshot.version,raw,replace,confirmed,await researchReviewDigest(review));
     setNotice(result);
     setConfirmed(false);
     setSnapshot(null);
     router.refresh();
   } catch (error) {
     setNotice(error instanceof Error ? error.message : "Save failed. Your research is retained.");
   } finally {setBusy(false)}
 }
 return <details open className={styles.optionalSection}><summary>Start research session</summary><div className={styles.researchForm}><label className={styles.researchField}>Research type<select value={mode} onChange={e=>setMode(e.target.value)}><option value="missing">Research missing information</option><option value="care">Species research</option>{marketEnabled&&<option value="market">Market research</option>}<option value="complete">Complete Index research (care, identification &amp; market)</option></select></label><p>{missingFields.length} unresolved care fields · {coverage.missing} unresolved identification fields · {marketEnabled?(regionalCoverage.length?regionalCoverage.filter(r=>r.vendors<5).length+" weak or missing markets":"Market coverage unavailable"):"Publish to enable market research"}</p><button className="button button-primary" type="button" disabled={!careRequested&&!marketRequested&&!identificationRequested} onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setNotice("Research prompt copied.")}catch{setNotice("Clipboard unavailable.")}}}>Copy research prompt</button><label className={styles.researchField}>Research JSON<textarea placeholder="Paste combined care, identification and market JSON…" rows={8} disabled={busy} value={raw} onChange={e=>{setRaw(e.target.value);setSnapshot(null);setConfirmed(false);setNotice("")}} spellCheck={false}/></label><div className={styles.draftActions}><button type="button" disabled={busy} onClick={()=>void cloud(true)}>Load cloud draft</button><button type="button" disabled={busy||!raw.trim()} onClick={()=>void cloud(false)}>Save cloud draft</button></div><label><input type="checkbox" disabled={busy} checked={replace} onChange={e=>{setReplace(e.target.checked);setSnapshot(null);setConfirmed(false)}}/> Include replacements for existing values</label><button className="button button-primary" type="button" disabled={busy||!raw.trim()} onClick={validate}>Validate &amp; review</button><button disabled={busy} className={styles.clearResearch} type="button" onClick={()=>{setRaw("");setSnapshot(null);setConfirmed(false);setNotice("")}}>Clear input</button>{review && <section aria-label="Combined research review">
 <h3>Review changes for {record.commonName || record.catalogueNumber}</h3>
 <p>{review.care.length} care fields · {review.claims.length} identification claims · {review.rows.length} listings</p>
 {review.care.length>0 && <details open><summary>Care changes</summary>{review.care.map(item=><div key={item.field}><strong>{item.label}</strong>{item.before && <p>Current · {item.before}</p>}<p style={{whiteSpace:"pre-wrap"}}>{item.after}</p></div>)}</details>}
 {review.claims.length>0 && <details open><summary>Identification evidence</summary>{review.claims.map(({label,claim})=><div key={label}><strong>{label}</strong><EvidencePreview claim={claim}/></div>)}</details>}
 {review.rows.length>0 && <details open><summary>Pricing evidence</summary>{review.rows.map((row,index)=><p key={index}><a href={row.listing_url} target="_blank" rel="noreferrer">{row.title}</a><br/>{row.name} · {row.country} · {row.currency} {row.price} for {row.quantity} · {row.available?"In stock":"Out of stock"} · {row.observed_at}<br/>Quantity evidence · {row.quantity_evidence}</p>)}</details>}
 {review.warnings.length>0 && <details open><summary>Skipped evidence</summary>{review.warnings.map((warning,index)=><p key={index}>{warning}</p>)}</details>}
 {review.care.length+review.claims.length+review.rows.length>0 && <><label><input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed these changes and checked the sources, quantities, prices and availability for any listings.</label>
 <button type="button" className="button button-primary" disabled={busy||!confirmed} onClick={save}>{busy?"Saving…":"Save reviewed research"}</button></>}
 </section>}<p role="status">{notice}</p></div></details>
}
