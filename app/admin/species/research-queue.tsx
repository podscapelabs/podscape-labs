import Link from "next/link";
import {getSpeciesRecords} from "@/lib/species-store";
import {changeResearchSessionStatus} from "./research-session-actions";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export default async function ResearchQueue({view="active"}:{view?:string}){
 if(!await isAdminAuthenticated())return null;
 const db=getSupabaseAdmin();if(!db)return <p>Research queue unavailable.</p>;
 const statuses=view==="history"?["archived","completed"]:["draft","review"];
 const {data,error}=await db.from("owner_research_sessions").select("id,species_id,kind,status,review_issues,updated_at,revision").in("status",statuses).order("updated_at",{ascending:false}).limit(100);
 if(error)return <p>Research queue temporarily unavailable.</p>;
 const names=new Map((await getSpeciesRecords()).map(r=>[r.id,r.commonName]));
 return <section id="research-queue"><h3>Research queue</h3><nav style={{display:"flex",gap:12}}><Link href="/admin/species?queue=active#research-queue">Active research</Link><Link href="/admin/species?queue=history#research-queue">Completed &amp; archived</Link></nav><p>Saved cloud drafts and evidence awaiting review. Nothing here is published automatically.</p>{!data?.length?<p>No saved research sessions.</p>:data.map(row=><div key={row.id} style={{padding:"12px 0",borderBottom:"1px solid var(--border, #8884)"}}><strong>{row.kind==="market"?"Market research":row.kind==="care"?"Care research":"Combined research"} · {row.status==="review"?"Needs review":row.status==="archived"?"Archived":row.status==="completed"?"Completed":"Draft"}</strong><p>{row.species_id?(names.get(row.species_id)||row.species_id):"Batch research"} · {Array.isArray(row.review_issues)?row.review_issues.length:0} flagged issues · {new Date(row.updated_at).toLocaleDateString("en-CA")}</p><Link href={row.species_id?"/admin/species?record="+encodeURIComponent(row.species_id)+"&tab="+(row.kind==="market"?"Market":"Research"):"/account/owner-tools/market-insights?tools=1"}>Resume research</Link><form action={changeResearchSessionStatus} style={{display:"flex",gap:8,flexWrap:"wrap"}}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="revision" value={row.revision}/>{row.status==="archived"||row.status==="completed"?<button type="submit" name="status" value="draft">Reopen</button>:<><button type="submit" name="status" value="completed">Mark completed</button><button type="submit" name="status" value="archived">Archive</button></>}</form></div>)}</section>
}
