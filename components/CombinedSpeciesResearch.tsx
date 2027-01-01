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
 const [raw,setRaw]=useState(""),[notice,setNotice]=useState(""),[showPrompt,setShowPrompt]=useState(false);
 const [revision,setRevision]=useState<number|null>(null),[busy,setBusy]=useState(false);
 async function cloud(load:boolean){setBusy(true);try{if(load){const saved=await loadResearchSession("combined",identity.id);if(saved&&raw&&raw!==saved.raw_input&&!window.confirm("Replace current research with cloud draft?"))return;setRevision(saved?.revision??0);if(saved){setRaw(saved.raw_input);setSnapshot(null);setConfirmed(false);}setNotice(saved?"Cloud draft loaded.":"No cloud draft yet.");}else{let rev=revision;if(rev===null){const saved=await loadResearchSession("combined",identity.id);if(saved){setNotice("Load the existing cloud draft before saving.");return}rev=0}setRevision(await saveResearchSession("combined",identity.id,raw,rev));setNotice("Cloud draft saved.");}}catch{setNotice("Cloud operation failed or a newer draft exists. Keep a copy of your current research.")}finally{setBusy(false)}}
 const [mode,setMode]=useState("complete");
 const careRequested=mode!=="market"&&(mode!=="missing"||missingFields.length>0),marketRequested=marketEnabled&&mode==="market",objective=mode==="missing"?"missing":"complete";
 const group=identity.organismGroup==="springtail"?"springtail":"isopod";
 const coverage=identificationCoverage(group,identity.identification);
 const identificationRequested=mode!=="market"&&(mode!=="missing"||coverage.missing>0);
 const identificationPrompt=identificationResearchPrompt(identity,mode==="missing").replace("Do not output care, pricing, photos, publication status or other existing fields. Return valid JSON only.","Place the identification research envelope in the outer identification section.");
 const blankIdentity=!identity.commonName && !identity.scientificName && !identity.morph;
 const [target,setTarget]=useState(record.requestedName || "");
 const prompt=[
   careRequested && IMPORT_RESEARCH_PROMPT,
   identificationRequested && identificationPrompt,
   blankIdentity && "Research target supplied by the keeper: "+JSON.stringify(target.trim())+". Verify this label. Populate supported names in care and omit uncertain scientific names.",
   "Index record: "+JSON.stringify({speciesId:identity.id,commonName:identity.commonName,scientificName:identity.scientificName,morph:identity.morph,organismGroup:group}),
   marketRequested && MARKET_PROMPT,
   marketRequested && "Current regional coverage: "+JSON.stringify(regionalCoverage),
   marketRequested && "Vendor discovery leads: "+JSON.stringify(vendors),
   careRequested && objective==="missing" && "Missing or unconfirmed care fields: "+JSON.stringify(missingFields),
   "Return one JSON object with speciesId "+JSON.stringify(identity.id)+" and only these sections:",
   careRequested && "care: the species profile. Preserve existing nonempty names and morph.",
   identificationRequested && "identification: the identification envelope including the same speciesId, organismGroup and versioned claims.",
   marketRequested && "market: the complete market schemaVersion/species object.",
   "This outer object overrides any standalone output format above."
 ].filter(Boolean).join("\n");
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
   if (document.querySelector('[data-profile-dirty="true"]')) {setNotice("Save your profile edits before applying research.");return;}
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
 return <details open className={styles.optionalSection}><summary>Research & import</summary><div className={styles.researchForm}><label className={styles.researchField}>Research type<select value={mode} onChange={e=>setMode(e.target.value)}><option value="complete">Species profile and identification</option><option value="missing">Fill research gaps</option>{marketEnabled&&<option value="market">Market research</option>}</select></label>{mode==="missing" && <p>{missingFields.length} care gaps · {coverage.missing} identification gaps</p>}{blankIdentity && <label className={styles.researchField}>Species or trade name to research<input value={target} readOnly={!!record.requestedName} onChange={event=>setTarget(event.target.value)} placeholder="Enter a name to generate a prompt"/></label>}<button className="button button-primary" type="button" disabled={(blankIdentity&&!target.trim())||(!careRequested&&!marketRequested&&!identificationRequested)} onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setNotice("Prompt copied. Paste it into your research tool, then paste its JSON answer below.")}catch{setShowPrompt(true);setNotice("Clipboard unavailable. Select and copy the complete prompt below.")}}}>Copy research prompt</button><button type="button" className="button button-outline" onClick={()=>setShowPrompt(v=>!v)}>{showPrompt?"Hide prompt":"View prompt"}</button>{showPrompt&&<label className={styles.researchField}>Complete research prompt<textarea readOnly rows={7} value={prompt} onFocus={e=>e.currentTarget.select()} spellCheck={false}/></label>}<label className={styles.researchField}>Paste research result (JSON)<textarea placeholder="Paste the copied JSON" rows={3} disabled={busy} value={raw} onChange={e=>{setRaw(e.target.value);setSnapshot(null);setConfirmed(false);setNotice("")}} spellCheck={false}/></label><details><summary>Import options</summary><div className={styles.draftActions}><button type="button" disabled={busy} onClick={()=>void cloud(true)}>Load cloud draft</button><button type="button" disabled={busy||!raw.trim()} onClick={()=>void cloud(false)}>Save cloud draft</button></div><label><input type="checkbox" disabled={busy} checked={replace} onChange={e=>{setReplace(e.target.checked);setSnapshot(null);setConfirmed(false)}}/> Include replacements for existing values</label></details><button className="button button-primary" type="button" disabled={busy||!raw.trim()} onClick={validate}>Validate &amp; review</button><button disabled={busy} className={styles.clearResearch} type="button" onClick={()=>{setRaw("");setSnapshot(null);setConfirmed(false);setNotice("")}}>Clear input</button>{review && <section aria-label="Combined research review">
 <h3>Review {review.next.commonName || review.next.scientificName || record.requestedName} · {record.catalogueNumber}</h3>{record.requestedName && <p>Member requested: {record.requestedName}</p>}
 <p>{review.care.length} care fields · {review.claims.length} identification claims · {review.rows.length} listings</p>
 {review.care.length>0 && <details open><summary>Care changes</summary>{review.care.map(item=><div key={item.field}><strong>{item.label}</strong>{item.before && <p>Current · {item.before}</p>}<p style={{whiteSpace:"pre-wrap"}}>{item.after}</p></div>)}</details>}
 {review.claims.length>0 && <details open><summary>Identification evidence</summary>{review.claims.map(({label,claim})=><div key={label}><strong>{label}</strong><EvidencePreview claim={claim}/></div>)}</details>}
 {review.rows.length>0 && <details open><summary>Pricing evidence</summary>{review.rows.map((row,index)=><p key={index}><a href={row.listing_url} target="_blank" rel="noreferrer">{row.title}</a><br/>{row.name} · {row.country} · {row.currency} {row.price} for {row.quantity} · {row.available?"In stock":"Out of stock"} · {row.observed_at}<br/>Quantity evidence · {row.quantity_evidence}</p>)}</details>}
 {review.warnings.length>0 && <details open><summary>Skipped evidence</summary>{review.warnings.map((warning,index)=><p key={index}>{warning}</p>)}</details>}
 {review.care.length+review.claims.length+review.rows.length>0 && <><label><input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed these changes and checked the sources, quantities, prices and availability for any listings.</label>
 <button type="button" className="button button-primary" disabled={busy||!confirmed} onClick={save}>{busy?"Saving…":"Save reviewed research"}</button></>}
 </section>}<p role="status">{notice}</p></div></details>
}
