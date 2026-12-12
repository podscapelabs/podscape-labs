"use client";
import {useState} from "react";
import {IMPORT_RESEARCH_PROMPT,parseSpeciesImport} from "@/lib/species-quick-import";
import {MARKET_PROMPT,reviewMarketImport} from "@/lib/market-quick-import";
import styles from "@/app/admin/species/ledger-desk.module.css";
type Identity={id:string;commonName:string;scientificName:string;morph:string};
export function CombinedSpeciesResearch({identity,marketEnabled,vendors=[],missingFields=[]}:{identity:Identity;marketEnabled:boolean;missingFields?:string[];vendors?:{name:string;country:string;feed_url:string}[]}){
 const [raw,setRaw]=useState(""),[notice,setNotice]=useState("");
 const [careRequested,setCareRequested]=useState(true),[marketRequested,setMarketRequested]=useState(marketEnabled),[objective,setObjective]=useState("missing");
 const prompt=(careRequested?IMPORT_RESEARCH_PROMPT:"")+"\n\n"+(marketEnabled&&marketRequested?MARKET_PROMPT:"")+"\nMissing or unconfirmed fields: "+JSON.stringify(missingFields)+"\nWhen objective is missing, prioritize these fields and omit already recorded fields unless correcting documented errors. Preserve exact identity.\nResearch objective: "+objective+". Only return requested sections: "+[careRequested?"care":"",marketEnabled&&marketRequested?"market":""].filter(Boolean).join(", ")+"\nExact Index identity: "+JSON.stringify(identity)+"\nVendor discovery leads: "+JSON.stringify(vendors)+"\nReturn ONE JSON object with speciesId matching the supplied id, care containing the species profile object, and market containing the complete market schemaVersion/species object. Either section may be omitted when not requested or unsupported. In care.evidenceNotes identify each applicable field researched but unsupported, using one line per field in the exact format Unsupported: fieldName — reason. Distinguish not applicable from not researched. Do not fill unsupported fields. Do not invent evidence. These outer wrapper instructions override separate output formatting instructions.";
 function distribute(){
 try{
 const data=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(data?.speciesId!==identity.id)throw Error("Species ID must match this record.");
 if(!data.care&&!data.market)throw Error("Provide care or market research.");
 const care=data.care?JSON.stringify(data.care):null,market=data.market?JSON.stringify(data.market):null;
 if(care){for(const key of ["commonName","scientificName","morph"] as const){if(data.care[key]!==undefined&&data.care[key]!==identity[key])throw Error("Care identity mismatch: "+key);}const result=parseSpeciesImport(care);if(result.error)throw Error(result.error);}
 if(market){if(!marketEnabled)throw Error("Publish this species before importing market pricing.");reviewMarketImport(market,[identity],true);}
 if(care)window.dispatchEvent(new CustomEvent("podscape-combined-care",{detail:care}));
 if(market){document.getElementById("combined-market-review")?.setAttribute("open","");window.dispatchEvent(new CustomEvent("podscape-combined-market",{detail:market}));}
 setNotice("Research loaded into the existing review panels. Review and save each section separately.");
 }catch(e){setNotice(e instanceof Error?e.message:"Invalid research JSON");}
 }
 return <details className={styles.optionalSection}><summary>Start research session</summary><div className={styles.quickImportPanel}><p>Choose what to research for this species.</p><label><input type="checkbox" checked={careRequested} onChange={e=>setCareRequested(e.target.checked)}/> Species profile and care</label>{marketEnabled&&<label><input type="checkbox" checked={marketRequested} onChange={e=>setMarketRequested(e.target.checked)}/> Market pricing</label>}<label>Research objective<select value={objective} onChange={e=>setObjective(e.target.value)}><option value="missing">Fill missing information</option><option value="refresh">Refresh existing evidence</option><option value="complete">Complete research</option></select></label><button type="button" disabled={!careRequested&&!marketRequested} onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setNotice("Combined prompt copied.")}catch{setNotice("Clipboard unavailable.")}}}>Copy combined research prompt</button><label>Research JSON<textarea rows={8} value={raw} onChange={e=>{setRaw(e.target.value);setNotice("")}} spellCheck={false}/></label><button type="button" disabled={!raw.trim()} onClick={distribute}>Load research for review</button><button type="button" onClick={()=>{setRaw("");setNotice("")}}>Clear</button><p role="status">{notice}</p></div></details>
}
