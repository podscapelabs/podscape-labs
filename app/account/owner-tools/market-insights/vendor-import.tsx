"use client";
import {useState} from "react";
import {importMarketVendors} from "./actions";
import {markets} from "@/lib/market-insights";
export default function VendorImport(){
 const [raw,setRaw]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const prompt="Discover established specialist isopod and springtail breeders globally. Prioritize BCoMushi, Eddy Lopez, Tropical Isopods, Mike's Bug Box, Isopod Keepers and InvertebrateSellers. Verify each vendor website and country, use stable marketplace seller identifiers where available, omit unverifiable sellers. Do not invent URLs. Supported markets: "+Object.keys(markets).join(", ")+". Return JSON: "+JSON.stringify({schemaVersion:1,vendors:[{name:"",country:"",url:"",notes:""}]})+". Optional marketplaceSellerId must be verified. Return all verified vendors; no pricing required.";
 return <section><h2>Bulk vendor discovery</h2><p>Discover specialist vendors and register them as research leads. Registration does not authorize automated access or verify prices.</p><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setMessage("Discovery prompt copied")}catch{setMessage("Clipboard unavailable")}}}>Copy vendor discovery prompt</button><label style={{display:"grid",gap:8}}>Vendor JSON<textarea rows={8} value={raw} disabled={busy} onChange={e=>setRaw(e.target.value)} style={{width:"100%",minWidth:0,boxSizing:"border-box"}}/></label><button type="button" disabled={busy||!raw.trim()} onClick={async()=>{setBusy(true);try{setMessage(await importMarketVendors(raw));setRaw("")}catch(e){setMessage(e instanceof Error?e.message:"Import failed")}finally{setBusy(false)}}}>{busy?"Importing…":"Import vendor leads"}</button><p role="status">{message}</p></section>;
}
