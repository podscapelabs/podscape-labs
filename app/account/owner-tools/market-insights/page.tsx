import marketDesk from "./market-desk.module.css";
import VendorFilter from "./vendor-filter";
import QuickImport from "./quick-import";
import VendorImport from "./vendor-import";
import {getSpeciesRecords} from "@/lib/species-store";
import {OwnerDeskHeader} from "@/components/OwnerDeskFoundation";
import desk from "@/app/admin/species/ledger-desk.module.css";
import {redirect} from "next/navigation";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {setObservationExclusion,registerMarketSource,setSourceApproval,approveListingMatch,setCanonicalSeller,recordMarketResearchCheck,linkDirectoryVendor} from "./actions";
import {markets} from "@/lib/market-insights";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape Owner",robots:{index:false,follow:false}};
export default async function MarketInsights({searchParams}:{searchParams:Promise<{record?:string;review?:string;tools?:string}>}){
 if(!(await isAdminAuthenticated()))redirect("/admin");
 const db=getSupabaseAdmin();
 const [sources,observations,directory,inbox,matches,speciesRecords,params]=await Promise.all([
   db?db.from("market_sources").select("id,currency,country,approved,name,vendor_key,feed_url,access_notes,canonical_seller_key,vendor_profile_id"):null,
   db?db.from("market_observations").select("id",{count:"exact",head:true}):null,
   db?db.from("vendor_profiles").select("id,business_name,country_code,status").eq("status","approved").not("user_id","is",null).order("business_name").limit(1000):null,
   db?db.from("market_listing_inbox").select("*").order("observed_at",{ascending:false}).limit(50):null,
   db?db.from("market_listing_matches").select("source_id,listing_url,title"):null,
   getSpeciesRecords(),searchParams
 ]);
 const pending=(inbox?.data||[]).filter(i=>!matches?.data?.some(m=>m.source_id===i.source_id&&m.listing_url===i.listing_url&&m.title===i.title));
 const records=speciesRecords
   .filter(r=>!r.archivedAt && r.status==="published" && r.kind==="species")
   .sort((a,b)=>a.catalogueNumber.localeCompare(b.catalogueNumber,"en",{numeric:true}) || a.commonName.localeCompare(b.commonName))
   .map(({id,commonName,scientificName,morph,catalogueNumber})=>({id,commonName,scientificName,morph,catalogueNumber}));
 const {record}=params;
 const toolsOnly=params.tools==="1";
 const singleReview=params.review==="singles";
 const selected=record ? records.find(r=>r.id===record) : records[0];
 const [summaries,units,evidence,checks]=await Promise.all([
   db&&selected?db.from("market_price_summary").select("*").eq("species_id",selected.id).order("country").order("quantity"):null,
   db&&selected?db.from("market_unit_summary").select("country,currency,unit_price,vendors,listings").eq("species_id",selected.id).order("country"):null,
   db&&selected?(singleReview?db.from("market_observations").select("id,source_id,listing_url,quantity,price,available,observed_at,excluded_at,exclusion_reason").eq("species_id",selected.id).eq("quantity",1):db.from("market_observations").select("id,source_id,listing_url,quantity,price,available,observed_at,excluded_at,exclusion_reason").eq("species_id",selected.id)).order("observed_at",{ascending:false}).order("id").limit(100):null,
   db&&selected?db.from("market_research_checks").select("id,source_id,outcome,checked_at,evidence_url,notes").eq("species_id",selected.id).order("checked_at",{ascending:false}).limit(100):null
 ]);
 const sourceById=new Map(sources?.data?.map(source=>[source.id,source]));
 const vendors=(sources?.data||[]).map(({name,country,feed_url})=>({name,country,feed_url}));
 const ready=Boolean(sources&&!sources.error&&observations&&!observations.error);
 return <main className={`admin-shell admin-ledger-desk ${desk.ownerSpeciesPage} ${marketDesk.root}`}>
   <OwnerDeskHeader area="Species Desk" title="Research tools" description="Manage vendor sources, batch research and pending evidence." icon="book" actions={[{href:"/admin/species",label:"Species Desk"},{href:"#batch-import",label:"Batch import"},{href:"#vendor-registry",label:"Vendors"},{href:"#listing-review",label:"Listing review"}]}/>
   <details id="batch-import" className={desk.optionalSection}><summary>Batch import</summary><QuickImport records={records} vendors={vendors}/></details>
   {!toolsOnly&&<div id="species-research" className="admin-ledger-layout">
     <aside className="admin-record-list">
       <div><span>Published species</span><strong>{records.length}</strong></div>
       <form method="get" className={desk.mobilePicker}>
         <label htmlFor="market-record">Choose a species record</label>
         <select id="market-record" name="record" defaultValue={selected?.id}>{records.map(r=><option key={r.id} value={r.id}>{r.catalogueNumber} · {r.commonName}</option>)}</select>
         <button className="button button-primary" disabled={!records.length}>Open record</button>
       </form>
       <details className={marketDesk.recordDirectory}><summary>Browse all species</summary><nav className={desk.recordLinks} aria-label="Market records">{records.map(r=><a key={r.id} href={`?record=${encodeURIComponent(r.id)}`} className={r.id===selected?.id?"is-active":""}><small>{r.catalogueNumber}</small><b>{r.commonName}</b><em>{r.scientificName}</em></a>)}</nav></details>
     </aside>
     {selected ? <section className={`admin-record-editor ${desk.editor}`} key={selected.id}>
       <header className="admin-record-editor-head"><div><p className="admin-kicker">{selected.catalogueNumber}</p><h2>{selected.commonName}</h2><p>{selected.scientificName} · {selected.morph}</p></div></header>
       <QuickImport records={[selected]} scoped vendors={vendors}/>
       <details className={desk.optionalSection}><summary>Regional pricing and coverage</summary><section className={desk.quickImportPanel}><h3>Collection value per pod</h3>
         {units?.error || !units ? <p>Per-pod pricing is unavailable.</p> : units.data.length ? <>
           {units.data.map(u=><div className={marketDesk.dataRow} key={u.country}><strong>{u.country} · {u.currency} {Number(Number(u.unit_price).toPrecision(4))} per pod</strong>
             <p>{u.listings} current offers · {u.vendors} {u.vendors===1?"seller":"sellers"}</p></div>)}
           <p>Collection value uses the average of sellers’ per-pod averages across singles and packs.</p>
         </> : <p>No current per-pod estimate.</p>}
         <h3>Research coverage by region</h3><p>Coverage counts registered source identities and sellers with current verified offers, not completed research checks.</p>{Object.keys(markets).map(country=>{const registered=new Set((sources?.data||[]).filter(s=>s.country===country).map(s=>s.canonical_seller_key||s.vendor_key)).size;const priced=units?.data?.find(u=>u.country===country)?.vendors;const lastCheck=checks?.data?.find(c=>sourceById.get(c.source_id)?.country===country);return <p key={country}>{country} · {registered} registered seller identities · {units?.error||!units?"Pricing unavailable":(priced||0)+" sellers with current offers"} · {lastCheck?"Latest recorded check "+new Date(lastCheck.checked_at).toLocaleDateString("en-CA"):"No recent check recorded"}</p>})}<h3>Current market prices by pack</h3>
         {(!summaries || summaries.error) ? <p>Pricing data is unavailable.</p> : summaries.data.length ? summaries.data.map(s=><div className={marketDesk.dataRow} key={s.country+"-"+s.quantity}>
           <strong>{s.country} · {s.quantity} individuals · {s.currency} {Number(s.average).toFixed(2)} average</strong>
           <p>{s.listings} listings · {s.vendors} vendors · {s.confidence} confidence · Updated {new Date(s.last_observed).toLocaleDateString("en-CA",{timeZone:"UTC"})}</p>
         </div>) : <p>No current verified prices for {selected.commonName}. Import reviewed listings to start coverage.</p>}
       </section></details>
       <details className={desk.optionalSection}><summary>Recent observations</summary><p><a href={"?record="+encodeURIComponent(selected.id)+(singleReview?"":"&review=singles")}>{singleReview?"Show all quantities":"Audit single-pod observations"}</a></p>
         <div className={desk.quickImportPanel}>{!evidence || evidence.error ? <p>Observation history is unavailable.</p> : evidence.data.length ? <>
           <p>Showing the latest {evidence.data.length} observations. Excluded evidence is retained but does not contribute to pricing.</p>
           {evidence.data.map(row=>{
             const source=sourceById.get(row.source_id);
             return <div className={marketDesk.dataRow} key={row.id}><a href={row.listing_url} target="_blank" rel="noreferrer">{source?.name || "Vendor listing"}</a>
               <p>{source?.country} · {source?.currency} {Number(row.price).toFixed(2)} / {row.quantity} individuals · {row.available?"In stock":"Out of stock"} · {new Date(row.observed_at).toLocaleDateString("en-CA",{timeZone:"UTC"})}</p>
               {row.excluded_at?<p>Excluded · {row.exclusion_reason}</p>:null}<form action={setObservationExclusion}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="species" value={selected.id}/><input type="hidden" name="exclude" value={row.excluded_at?"false":"true"}/>{!row.excluded_at?<label>Exclusion reason<input name="reason" required maxLength={1000} placeholder="Incorrect quantity, price or identity"/></label>:null}<button type="submit">{row.excluded_at?"Restore observation":"Exclude from pricing"}</button></form>
             </div>;
           })}
         </> : <p>No observations saved for this species yet.</p>}</div>
       </details>
       <details className={desk.optionalSection}><summary>Vendor research history</summary><div className={desk.quickImportPanel}>{checks?.error||!checks?<p>Research history setup pending.</p>:<><form action={recordMarketResearchCheck}><input type="hidden" name="species" value={selected.id}/><label>Vendor<select name="source" required>{sources?.data?.map(s=><option key={s.id} value={s.id}>{s.country} · {s.name}</option>)}</select></label><label>Outcome<select name="outcome"><option value="offers_found">Offers found</option><option value="no_matching_stock">No matching stock</option><option value="inaccessible">Website inaccessible</option><option value="inconclusive">Inconclusive</option></select></label><label>Evidence or attempted URL<input type="url" name="evidence" required/></label><label>Research notes<textarea name="notes" maxLength={2000}/></label><button disabled={!sources?.data?.length}>Record check</button></form><p>Latest 100 checks for this species; checks do not create pricing observations.</p>{checks.data.map(c=><div key={c.id}><strong>{sourceById.get(c.source_id)?.name||"Vendor"} · {c.outcome.replaceAll("_"," ")}</strong><p>{new Date(c.checked_at).toLocaleString("en-CA",{timeZone:"UTC"})} UTC · <a href={c.evidence_url} target="_blank" rel="noreferrer">Evidence</a></p><p>{c.notes}</p></div>)}</>}</div></details>
     </section> : <p>{records.length ? "Select a published species to open its market record." : "No published Index species available."}</p>}
   </div>}
   <details id="vendor-registry" className={desk.optionalSection}><summary>Vendor Registry and research tools</summary><article className={styles.card}><h2>Research status</h2><p>{ready?"Database connected. Automated collection is not configured.":"Research database setup pending."}</p><p>Approved sources: {ready?sources?.data?.filter(s=>s.approved).length:"Unavailable"}</p><p>Historical observations: {ready?observations?.count:"Unavailable"}</p></article>
 <details className={marketDesk.toolSection}><summary>Regional vendor coverage</summary><article className={styles.card}>{Object.entries(markets).map(([country,currency])=><p key={country}>{country} · {currency} · {ready?sources?.data?.filter(s=>s.country===country).length+" registered sources":"Setup pending"}</p>)}</article></details>
 {ready&&<><article className={styles.card}><VendorImport/></article><article className={styles.card}><h2>Register source</h2><form action={registerMarketSource}><label>Vendor name<input name="name" required maxLength={150}/></label><label>Independent vendor identifier<input name="vendor" required maxLength={150}/></label><label>Market<select name="country">{Object.keys(markets).map(c=><option key={c}>{c}</option>)}</select></label><label>Source URL<input name="url" type="url" required/></label><label>Access permission notes<textarea name="notes" required maxLength={2000}/></label><button>Register for review</button></form></article><article className={styles.card}><h2>Source registry</h2><p><a href="/admin/vendors">Manage Vendor Directory</a></p><VendorFilter>{[...(sources?.data||[])].sort((a,b)=>a.country.localeCompare(b.country)||a.name.localeCompare(b.name)).map(s=><details className={marketDesk.vendor} key={s.id} data-vendor-search={`${s.name} ${s.country} ${s.feed_url} ${s.approved?"approved":"pending"}`}><summary><strong>{s.name}</strong><small>{s.country} · {s.approved?"Approved":"Pending"}</small></summary><p>{s.feed_url}</p>{directory&&!directory.error&&<form action={linkDirectoryVendor}><input type="hidden" name="id" value={s.id}/><label>Approved PodScape member vendor<select name="profile" defaultValue={s.vendor_profile_id||""}><option value="">Not linked</option>{directory.data.map(v=><option key={v.id} value={v.id}>{v.business_name} · {v.country_code||"Unknown region"} · {v.status}</option>)}</select></label><label><input type="checkbox" name="verified" required/> Confirm this business identity</label><button>Save directory link</button></form>}<p>{s.access_notes}</p><p>{s.approved?"Approved source":"Pending review — pricing imports for this exact source require approval."}</p><form action={setCanonicalSeller}><input type="hidden" name="id" value={s.id}/><label>Canonical seller key<input name="sellerKey" defaultValue={s.canonical_seller_key||""} maxLength={150} placeholder="Leave blank to unlink"/></label><small>Use the same verified key across storefronts owned by the same seller. Blank restores the original identity.</small><label><input type="checkbox" name="verified" required/> I verified this identity or intend to unlink it.</label><button>Save seller identity</button></form><form action={setSourceApproval}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="approved" value={String(!s.approved)}/><button>{s.approved?"Suspend source":"Approve permitted access"}</button></form></details>)}</VendorFilter></article></>}
 </details><details id="listing-review" className={desk.optionalSection}><summary>Listing review ({pending.length})</summary><article className={styles.card}>{inbox?.error||matches?.error?<p>Ingestion database setup pending.</p>:pending.length?pending.map(i=><form key={i.source_id+i.listing_url+i.quantity} action={approveListingMatch}><p>{i.title} · {i.quantity} individuals · {i.price}</p><p>{i.listing_url}</p><input type="hidden" name="source" value={i.source_id}/><input type="hidden" name="url" value={i.listing_url}/><input type="hidden" name="title" value={i.title}/><label>Exact Index record ID<input name="species" required/></label><button>Verify match</button></form>):<p>No pending listings in the latest batch.</p>}</article>
 </details><details className={desk.optionalSection}><summary>Research standards</summary><article className={styles.card}><p>Target: 10 current listings from at least five independent vendors per species, region and culture size. Exact verified matches only. No automatic international fallback.</p></article></details></main>;
}
