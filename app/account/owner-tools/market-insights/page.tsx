import QuickImport from "./quick-import";
import {getSpeciesRecords} from "@/lib/species-store";
import Link from "next/link";
import {redirect} from "next/navigation";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {registerMarketSource,setSourceApproval,approveListingMatch} from "./actions";
import {markets} from "@/lib/market-insights";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape Owner",robots:{index:false,follow:false}};
export default async function MarketInsights(){
 if(!(await isAdminAuthenticated()))redirect("/admin");
 const db=getSupabaseAdmin();
 const [sources,observations]=db?await Promise.all([db.from("market_sources").select("id,country,approved,name,vendor_key,feed_url,access_notes"),db.from("market_observations").select("id",{count:"exact",head:true})]):[null,null];
 const inbox=db?await db.from("market_listing_inbox").select("*").order("observed_at",{ascending:false}).limit(50):null;
 const matches=db?await db.from("market_listing_matches").select("source_id,listing_url,title"):null;
 const pending=(inbox?.data||[]).filter(i=>!matches?.data?.some(m=>m.source_id===i.source_id&&m.listing_url===i.listing_url&&m.title===i.title));
 const summaries=db?await db.from("market_price_summary").select("*").order("vendors",{ascending:false}).limit(30):null;
 const records=(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species").map(({id,commonName,scientificName,morph})=>({id,commonName,scientificName,morph}));
 const ready=Boolean(sources&&!sources.error&&observations&&!observations.error);
 return <main className={styles.page}><Link href="/account/owner-tools">← Owner Tools</Link><h1>Market Insights</h1><p>Private research workspace. No member valuations are published.</p>
 <article className={styles.card}><QuickImport records={records}/></article><article className={styles.card}><h2>Research status</h2><p>{ready?"Database connected. Automated collection is not configured.":"Research database setup pending."}</p><p>Approved sources: {ready?sources?.data?.filter(s=>s.approved).length:"Unavailable"}</p><p>Historical observations: {ready?observations?.count:"Unavailable"}</p></article>
 <article className={styles.card}><h2>Regional markets</h2>{Object.entries(markets).map(([country,currency])=><p key={country}>{country} · {currency} · {ready?sources?.data?.filter(s=>s.country===country&&s.approved).length+" approved sources":"Setup pending"}</p>)}</article>
 {ready&&<><article className={styles.card}><h2>Register source</h2><form action={registerMarketSource}><label>Vendor name<input name="name" required maxLength={150}/></label><label>Independent vendor identifier<input name="vendor" required maxLength={150}/></label><label>Market<select name="country">{Object.keys(markets).map(c=><option key={c}>{c}</option>)}</select></label><label>Source URL<input name="url" type="url" required/></label><label>Access permission notes<textarea name="notes" required maxLength={2000}/></label><button>Register for review</button></form></article><article className={styles.card}><h2>Source registry</h2>{sources?.data?.map(s=><section key={s.id}><h3>{s.name} · {s.country}</h3><p>{s.feed_url}</p><p>{s.access_notes}</p><form action={setSourceApproval}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="approved" value={String(!s.approved)}/><button>{s.approved?"Suspend source":"Approve permitted access"}</button></form></section>)}</article></>}
 <article className={styles.card}><h2>Listing review</h2>{inbox?.error||matches?.error?<p>Ingestion database setup pending.</p>:pending.length?pending.map(i=><form key={i.source_id+i.listing_url+i.quantity} action={approveListingMatch}><p>{i.title} · {i.quantity} individuals · {i.price}</p><p>{i.listing_url}</p><input type="hidden" name="source" value={i.source_id}/><input type="hidden" name="url" value={i.listing_url}/><input type="hidden" name="title" value={i.title}/><label>Exact Index record ID<input name="species" required/></label><button>Verify match</button></form>):<p>No pending listings in the latest batch.</p>}</article>
 <article className={styles.card}><h2>Verified market coverage</h2>{summaries?.error?<p>Aggregate database setup pending.</p>:summaries?.data?.length?summaries.data.map(s=><p key={s.species_id+s.country+s.quantity}>{s.species_id} · {s.country} · {s.quantity} individuals · {s.currency} {s.average} average across {s.vendors} vendors · {s.confidence}</p>):<p>No verified pricing evidence yet.</p>}</article>
 <article className={styles.card}><h2>Research standards</h2><p>Target: 10 current listings from at least five independent vendors per species, region and culture size. Exact verified matches only. No automatic international fallback.</p></article></main>;
}
