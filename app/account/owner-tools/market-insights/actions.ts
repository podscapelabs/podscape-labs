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

export async function importMarketVendors(raw:string){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 if(typeof raw!=="string"||raw.length>200000)throw new Error("Maximum 200,000 characters");
 const input=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(input?.schemaVersion!==1||!Array.isArray(input.vendors)||!input.vendors.length||input.vendors.length>500)throw new Error("Expected schemaVersion 1 and 1–500 vendors");
 const rows=new Map<string,{name:string;vendor_key:string;country:string;currency:string;feed_url:string;access_notes:string;approved:boolean}>();
 for(const v of input.vendors){
  if(!v||typeof v.name!=="string"||!v.name.trim()||v.name.length>150||typeof v.country!=="string"||!Object.prototype.hasOwnProperty.call(markets,v.country)||typeof v.url!=="string"||v.url.length>2048)throw new Error("Invalid vendor entry");
  const u=new URL(v.url);if(u.protocol!=="https:"||u.username||u.password||u.port)throw new Error("HTTPS vendor URLs required");
  u.hash="";const host=u.hostname.replace(/^www\./,"");
  const seller=v.marketplaceSellerId;
  if(seller!==undefined&&(typeof seller!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(seller)))throw new Error("Invalid marketplace seller identifier");
  const key=host+(seller?":"+seller:"");
  const notes=typeof v.notes==="string"?v.notes.trim():"";
  if(notes.length>2000)throw new Error("Vendor notes too long");
  const feed=seller?u.href:u.origin;
  rows.set([key,v.country,feed].join("|"),{name:v.name.trim(),vendor_key:key,country:v.country,currency:markets[v.country as keyof typeof markets],feed_url:feed,access_notes:notes,approved:false});
 }
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.from("market_sources").upsert(Array.from(rows.values()),{onConflict:"vendor_key,country,feed_url",ignoreDuplicates:true});
 if(error)throw new Error("Vendor import failed");
 revalidatePath("/account/owner-tools/market-insights");
 return "Submitted "+rows.size+" unique vendor leads. Existing sources and approvals were preserved; new sources require review.";
}

export async function setCanonicalSeller(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const id=String(form.get("id")||""),key=String(form.get("sellerKey")||"").trim().toLowerCase();
 if(!/^[0-9a-f-]{36}$/i.test(id)||key&&!/^[a-z0-9][a-z0-9._:-]{0,149}$/.test(key)||form.get("verified")!=="on")throw new Error("Confirm verified seller identity");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.from("market_sources").update({canonical_seller_key:key||null}).eq("id",id);
 if(error)throw new Error("Unable to save seller identity");
 revalidatePath("/account/owner-tools/market-insights");revalidatePath("/market");
}

export async function recordMarketResearchCheck(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const source=String(form.get("source")||""),species=String(form.get("species")||""),outcome=String(form.get("outcome")||""),notes=String(form.get("notes")||"").trim();
 const url=new URL(String(form.get("evidence")||""));
 if(!["offers_found","no_matching_stock","inaccessible","inconclusive"].includes(outcome)||notes.length>2000||url.protocol!=="https:"||url.username||url.password||url.href.length>2048)throw new Error("Invalid research check");
 const {getSpeciesRecords}=await import("@/lib/species-store");
 if(!(await getSpeciesRecords()).some(r=>r.id===species&&!r.archivedAt&&r.status==="published"&&r.kind==="species"))throw new Error("Invalid species");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {error}=await db.from("market_research_checks").insert({source_id:source,species_id:species,outcome,evidence_url:url.href,notes});
 if(error)throw new Error("Unable to record research check");
 revalidatePath("/account/owner-tools/market-insights");
}

export async function linkDirectoryVendor(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const id=String(form.get("id")||""),profile=String(form.get("profile")||"");
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(id)||(profile&&!uuid.test(profile))||form.get("verified")!=="on")throw new Error("Confirm directory identity");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 if(profile){const {data,error}=await db.from("vendor_profiles").select("id").eq("id",profile).eq("status","approved").not("user_id","is",null).maybeSingle();if(error||!data)throw new Error("Directory profile unavailable");}
 const {error}=await db.from("market_sources").update({vendor_profile_id:profile||null}).eq("id",id);
 if(error)throw new Error("Unable to link directory profile");
 revalidatePath("/account/owner-tools/market-insights");
}

export async function setObservationExclusion(form:FormData){
 if(!(await isAdminAuthenticated()))throw new Error("Owner access required");
 const id=String(form.get("id")||""),species=String(form.get("species")||""),exclude=form.get("exclude")==="true",reason=String(form.get("reason")||"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!species||reason.length>1000||(exclude&&!reason))throw new Error("Provide a valid observation and exclusion reason");
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {data,error}=await db.from("market_observations").update({excluded_at:exclude?new Date().toISOString():null,exclusion_reason:exclude?reason:null}).eq("id",id).eq("species_id",species).select("id").maybeSingle();
 if(error||!data)throw new Error("Unable to update observation. Check database migration status.");
 revalidatePath("/","layout");
}
