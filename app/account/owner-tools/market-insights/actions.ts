"use server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getWritableSupabaseAdmin} from "@/lib/supabase-admin";
import {markets} from "@/lib/market-insights";
import {revalidatePath} from "next/cache";
export async function registerMarketSource(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const name=String(form.get("name")||"").trim(),vendor=String(form.get("vendor")||"").trim().toLowerCase(),country=String(form.get("country")||""),notes=String(form.get("notes")||"").trim();
 const url=new URL(String(form.get("url")||""));
 if(!name||name.length>150||!vendor||vendor.length>150||!Object.prototype.hasOwnProperty.call(markets,country)||url.protocol!=="https:"||url.username||url.password||url.port||url.href.length>2048||notes.length>2000)throw new Error("Invalid source details");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.from("market_sources").insert({name,vendor_key:vendor,country,currency:markets[country as keyof typeof markets],feed_url:url.href,access_notes:notes,approved:false});if(error)throw new Error("Unable to register source");
 revalidatePath("/account/owner-tools/market-insights");
}
export async function setSourceApproval(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const id=String(form.get("id")||""),approved=form.get("approved")==="true";
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.from("market_sources").update({approved}).eq("id",id);if(error)throw new Error("Unable to update source");
 revalidatePath("/account/owner-tools/market-insights");
}

export async function approveListingMatch(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const source=String(form.get("source")||""),url=String(form.get("url")||""),title=String(form.get("title")||""),species=String(form.get("species")||"");
 const {data:listing}=await db.from("market_listing_inbox").select("title").eq("source_id",source).eq("listing_url",url).eq("title",title).limit(1).maybeSingle();
 if(!listing)throw new Error("Listing changed");
 const {getSpeciesRecords}=await import("@/lib/species-store");
 const {isSpeciesRecordActive}=await import("@/data/species");
 if(!(await getSpeciesRecords()).some(r=>r.id===species&&isSpeciesRecordActive(r)))throw new Error("Invalid Index record");
 const {error}=await db.from("market_listing_matches").upsert({source_id:source,listing_url:url,title,species_id:species},{onConflict:"source_id,listing_url,title"});if(error)throw new Error("Unable to save match");
 const {error:record}=await db.rpc("record_verified_market_listings",{p_source:source});if(record)throw new Error("Unable to record observations");
 revalidatePath("/account/owner-tools/market-insights");
}

export async function saveMarketImport(raw:string,reviewed:boolean,speciesId?:string){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 if(reviewed!==true)throw new Error("Confirm evidence review before importing");
 const {parseMarketImport}=await import("@/lib/market-quick-import");
 const {getSpeciesRecords}=await import("@/lib/species-store");
 const rows=parseMarketImport(raw,(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species"&&(!speciesId||r.id===speciesId)),Boolean(speciesId));
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.rpc("import_reviewed_market_evidence",{p_rows:rows});if(error)throw new Error("Import failed; database setup or evidence conflict");
 revalidatePath("/account/owner-tools/market-insights");return "Submitted "+rows.length+" reviewed observations. Existing identical observations are retained without duplication.";
}
