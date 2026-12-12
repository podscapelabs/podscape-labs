
import desk from "@/app/admin/species/ledger-desk.module.css";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {markets} from "@/lib/market-insights";
import {setObservationExclusion,recordMarketResearchCheck} from "./actions";
export default async function SpeciesMarketEvidence({selected,singleReview=false,baseHref="/admin/species"}:{selected:{id:string;commonName:string};singleReview?:boolean;baseHref?:string}){
 if(!(await isAdminAuthenticated()))return null;
 const db=getSupabaseAdmin();
 const sources=db?await db.from("market_sources").select("id,currency,country,name,vendor_key,canonical_seller_key"):null;
 const [summaries,units,evidence,checks]=await Promise.all([
   db&&selected?db.from("market_price_summary").select("*").eq("species_id",selected.id).order("country").order("quantity"):null,
   db&&selected?db.from("market_unit_summary").select("country,currency,unit_price,vendors,listings").eq("species_id",selected.id).order("country"):null,
   db&&selected?(singleReview?db.from("market_observations").select("id,source_id,listing_url,quantity,price,available,observed_at,excluded_at,exclusion_reason").eq("species_id",selected.id).eq("quantity",1):db.from("market_observations").select("id,source_id,listing_url,quantity,price,available,observed_at,excluded_at,exclusion_reason").eq("species_id",selected.id)).order("observed_at",{ascending:false}).order("id").limit(100):null,
   db&&selected?db.from("market_research_checks").select("id,source_id,outcome,checked_at,evidence_url,notes").eq("species_id",selected.id).order("checked_at",{ascending:false}).limit(100):null
 ]);
 const sourceById=new Map(sources?.data?.map(source=>[source.id,source]));

 return <div id="market-evidence" className={desk.marketEvidence}>       <details className={desk.optionalSection}><summary>Regional pricing &amp; coverage</summary><section className={desk.marketEvidencePanel}><h3>Collection value per pod</h3>
         {units?.error || !units ? <p>Per-pod pricing is unavailable.</p> : units.data.length ? <>
           {units.data.map(u=><div className={desk.marketEvidenceRow} key={u.country}><strong>{u.country} · {u.currency} {Number(Number(u.unit_price).toPrecision(4))} per pod</strong>
             <p>{u.listings} current offers · {u.vendors} {u.vendors===1?"seller":"sellers"}</p></div>)}
           <p>Collection value uses the average of sellers’ per-pod averages across singles and packs.</p>
         </> : <p>No current per-pod estimate.</p>}
         <h3>Research coverage by region</h3><p>Coverage counts registered source identities and sellers with current verified offers, not completed research checks.</p>{Object.keys(markets).map(country=>{const registered=new Set((sources?.data||[]).filter(s=>s.country===country).map(s=>s.canonical_seller_key||s.vendor_key)).size;const priced=units?.data?.find(u=>u.country===country)?.vendors;const lastCheck=checks?.data?.find(c=>sourceById.get(c.source_id)?.country===country);return <p key={country}>{country} · {registered} registered seller identities · {units?.error||!units?"Pricing unavailable":(priced||0)+" sellers with current offers"} · {lastCheck?"Latest recorded check "+new Date(lastCheck.checked_at).toLocaleDateString("en-CA"):"No recent check recorded"}</p>})}<h3>Current market prices by pack</h3>
         {(!summaries || summaries.error) ? <p>Pricing data is unavailable.</p> : summaries.data.length ? summaries.data.map(s=><div className={desk.marketEvidenceRow} key={s.country+"-"+s.quantity}>
           <strong>{s.country} · {s.quantity} individuals · {s.currency} {Number(s.average).toFixed(2)} average</strong>
           <p>{s.listings} listings · {s.vendors} vendors · {s.confidence} confidence · Updated {new Date(s.last_observed).toLocaleDateString("en-CA",{timeZone:"UTC"})}</p>
         </div>) : <p>No current verified prices for {selected.commonName}. Import reviewed listings to start coverage.</p>}
       </section></details>
       <details className={desk.optionalSection}><summary>Recent observations · {evidence?.data?.length??0}</summary><p><a href={baseHref+(baseHref.includes("?")?"&":"?")+"record="+encodeURIComponent(selected.id)+(singleReview?"":"&review=singles")+"#market-evidence"}>{singleReview?"Show all quantities":"Audit single-pod observations"}</a></p>
         <div className={desk.marketEvidencePanel}>{!evidence || evidence.error ? <p>Observation history is unavailable.</p> : evidence.data.length ? <>
           <p>Showing the latest {evidence.data.length} observations. Excluded evidence is retained but does not contribute to pricing.</p>
           {evidence.data.map(row=>{
             const source=sourceById.get(row.source_id);
             return <div className={desk.marketEvidenceRow} key={row.id}><a href={row.listing_url} target="_blank" rel="noreferrer">{source?.name || "Vendor listing"}</a>
               <p>{source?.country} · {source?.currency} {Number(row.price).toFixed(2)} / {row.quantity} individuals · {row.available?"In stock":"Out of stock"} · {new Date(row.observed_at).toLocaleDateString("en-CA",{timeZone:"UTC"})}</p>
               {row.excluded_at?<p>Excluded · {row.exclusion_reason}</p>:null}<details className={desk.observationAction}><summary>{row.excluded_at?"Restore":"Exclude"}</summary><form action={setObservationExclusion}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="species" value={selected.id}/><input type="hidden" name="exclude" value={row.excluded_at?"false":"true"}/>{!row.excluded_at?<label>Exclusion reason<input name="reason" required maxLength={1000} placeholder="Incorrect quantity, price or identity"/></label>:null}<button type="submit">{row.excluded_at?"Restore observation":"Exclude from pricing"}</button></form></details>
             </div>;
           })}
         </> : <p>No observations saved for this species yet.</p>}</div>
       </details>
       <details className={desk.optionalSection}><summary>Vendor checks · {checks?.data?.length??0}</summary><div className={desk.marketEvidencePanel}>{checks?.error||!checks?<p>Research history setup pending.</p>:<><form action={recordMarketResearchCheck}><input type="hidden" name="species" value={selected.id}/><label>Vendor<select name="source" required>{sources?.data?.map(s=><option key={s.id} value={s.id}>{s.country} · {s.name}</option>)}</select></label><label>Outcome<select name="outcome"><option value="offers_found">Offers found</option><option value="no_matching_stock">No matching stock</option><option value="inaccessible">Website inaccessible</option><option value="inconclusive">Inconclusive</option></select></label><label>Evidence or attempted URL<input type="url" name="evidence" required/></label><label>Research notes<textarea name="notes" maxLength={2000}/></label><button disabled={!sources?.data?.length}>Record check</button></form><p>Latest 100 checks for this species; checks do not create pricing observations.</p>{checks.data.map(c=><div key={c.id}><strong>{sourceById.get(c.source_id)?.name||"Vendor"} · {c.outcome.replaceAll("_"," ")}</strong><p>{new Date(c.checked_at).toLocaleString("en-CA",{timeZone:"UTC"})} UTC · <a href={c.evidence_url} target="_blank" rel="noreferrer">Evidence</a></p><p>{c.notes}</p></div>)}</>}</div></details>
</div>;
}
