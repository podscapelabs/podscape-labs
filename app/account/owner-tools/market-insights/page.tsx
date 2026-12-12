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
import {registerMarketSource,setSourceApproval,approveListingMatch,setCanonicalSeller,linkDirectoryVendor} from "./actions";
import {markets} from "@/lib/market-insights";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Species Research Tools | PodScape Owner",robots:{index:false,follow:false}};
export default async function MarketInsights({searchParams}:{searchParams:Promise<{record?:string;review?:string;tools?:string}>}){
 if(!(await isAdminAuthenticated()))redirect("/admin");
 const requested=await searchParams;
 if(requested.tools!=="1")redirect("/admin/species"+(requested.record?"?record="+encodeURIComponent(requested.record)+"&tab=Market":""));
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
 const vendors=(sources?.data||[]).map(({name,country,feed_url})=>({name,country,feed_url}));
 const ready=Boolean(sources&&!sources.error&&observations&&!observations.error);
 return <main className={`admin-shell admin-ledger-desk ${desk.ownerSpeciesPage} ${marketDesk.root}`}>
   <OwnerDeskHeader area="Species Desk" title="Research tools" description="Manage vendor sources, batch research and pending evidence." icon="book" actions={[{href:"/admin/species",label:"Species Desk"},{href:"#batch-import",label:"Batch import"},{href:"#vendor-registry",label:"Vendors"},{href:"#listing-review",label:"Listing review"}]}/>
   <details id="batch-import" className={desk.optionalSection}><summary>Batch import</summary><QuickImport records={records} vendors={vendors}/></details>
   <details id="vendor-registry" className={desk.optionalSection}><summary>Vendor Registry and research tools</summary><article className={styles.card}><h2>Research status</h2><p>{ready?"Database connected. Automated collection is not configured.":"Research database setup pending."}</p><p>Approved sources: {ready?sources?.data?.filter(s=>s.approved).length:"Unavailable"}</p><p>Historical observations: {ready?observations?.count:"Unavailable"}</p></article>
 <details className={marketDesk.toolSection}><summary>Regional vendor coverage</summary><article className={styles.card}>{Object.entries(markets).map(([country,currency])=><p key={country}>{country} · {currency} · {ready?sources?.data?.filter(s=>s.country===country).length+" registered sources":"Setup pending"}</p>)}</article></details>
 {ready&&<><article className={styles.card}><VendorImport/></article><article className={styles.card}><h2>Register source</h2><form action={registerMarketSource}><label>Vendor name<input name="name" required maxLength={150}/></label><label>Independent vendor identifier<input name="vendor" required maxLength={150}/></label><label>Market<select name="country">{Object.keys(markets).map(c=><option key={c}>{c}</option>)}</select></label><label>Source URL<input name="url" type="url" required/></label><label>Access permission notes<textarea name="notes" required maxLength={2000}/></label><button>Register for review</button></form></article><article className={styles.card}><h2>Source registry</h2><p><a href="/admin/vendors">Manage Vendor Directory</a></p><VendorFilter>{[...(sources?.data||[])].sort((a,b)=>a.country.localeCompare(b.country)||a.name.localeCompare(b.name)).map(s=><details className={marketDesk.vendor} key={s.id} data-vendor-search={`${s.name} ${s.country} ${s.feed_url} ${s.approved?"approved":"pending"}`}><summary><strong>{s.name}</strong><small>{s.country} · {s.approved?"Approved":"Pending"}</small></summary><p>{s.feed_url}</p>{directory&&!directory.error&&<form action={linkDirectoryVendor}><input type="hidden" name="id" value={s.id}/><label>Approved PodScape member vendor<select name="profile" defaultValue={s.vendor_profile_id||""}><option value="">Not linked</option>{directory.data.map(v=><option key={v.id} value={v.id}>{v.business_name} · {v.country_code||"Unknown region"} · {v.status}</option>)}</select></label><label><input type="checkbox" name="verified" required/> Confirm this business identity</label><button>Save directory link</button></form>}<p>{s.access_notes}</p><p>{s.approved?"Approved source":"Pending review — pricing imports for this exact source require approval."}</p><form action={setCanonicalSeller}><input type="hidden" name="id" value={s.id}/><label>Canonical seller key<input name="sellerKey" defaultValue={s.canonical_seller_key||""} maxLength={150} placeholder="Leave blank to unlink"/></label><small>Use the same verified key across storefronts owned by the same seller. Blank restores the original identity.</small><label><input type="checkbox" name="verified" required/> I verified this identity or intend to unlink it.</label><button>Save seller identity</button></form><form action={setSourceApproval}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="approved" value={String(!s.approved)}/><button>{s.approved?"Suspend source":"Approve permitted access"}</button></form></details>)}</VendorFilter></article></>}
 </details><details id="listing-review" className={desk.optionalSection}><summary>Listing review ({pending.length})</summary><article className={styles.card}>{inbox?.error||matches?.error?<p>Ingestion database setup pending.</p>:pending.length?pending.map(i=><form key={i.source_id+i.listing_url+i.quantity} action={approveListingMatch}><p>{i.title} · {i.quantity} individuals · {i.price}</p><p>{i.listing_url}</p><input type="hidden" name="source" value={i.source_id}/><input type="hidden" name="url" value={i.listing_url}/><input type="hidden" name="title" value={i.title}/><label>Exact Index record ID<input name="species" required/></label><button>Verify match</button></form>):<p>No pending listings in the latest batch.</p>}</article>
 </details><details className={desk.optionalSection}><summary>Research standards</summary><article className={styles.card}><p>Target: 10 current listings from at least five independent vendors per species, region and culture size. Exact verified matches only. No automatic international fallback.</p></article></details></main>;
}
