import Link from "next/link";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export default async function ResearchQueue(){
 if(!await isAdminAuthenticated())return null;
 const db=getSupabaseAdmin();if(!db)return <p>Research queue unavailable.</p>;
 const {data,error}=await db.from("owner_research_sessions").select("id,species_id,kind,status,review_issues,updated_at").in("status",["draft","review"]).order("updated_at",{ascending:false}).limit(100);
 if(error)return <p>Research queue temporarily unavailable.</p>;
 return <section><h3>Research queue</h3><p>Saved cloud drafts and evidence awaiting review. Nothing here is published automatically.</p>{!data?.length?<p>No saved research sessions.</p>:data.map(row=><div key={row.id} style={{padding:"12px 0",borderBottom:"1px solid var(--border, #8884)"}}><strong>{row.kind==="market"?"Market research":row.kind==="care"?"Care research":"Combined research"} · {row.status==="review"?"Needs review":"Draft"}</strong><p>{row.species_id||"Batch research"} · {Array.isArray(row.review_issues)?row.review_issues.length:0} flagged issues · {new Date(row.updated_at).toLocaleDateString("en-CA")}</p><Link href={row.species_id?"/admin/species?record="+encodeURIComponent(row.species_id)+"&tab="+(row.kind==="market"?"Market":"Research"):"/account/owner-tools/market-insights?tools=1"}>Resume research</Link></div>)}</section>
}
