import "server-only";
import {getWritableSupabaseAdmin} from "@/lib/supabase-admin";
export async function ingestMarketFeed(sourceId:string,raw:unknown){
 const db=getWritableSupabaseAdmin();if(!db)throw new Error("Database unavailable");
 const {data:source,error}=await db.from("market_sources").select("id,approved,currency").eq("id",sourceId).single();
 if(error||!source?.approved)throw new Error("Source is not approved");
 if(!Array.isArray(raw)||raw.length>500)throw new Error("Expected up to 500 listing records");
 const rows=raw.map((v:unknown)=>{
 if(!v||typeof v!=="object")throw new Error("Invalid listing");
 const x=v as Record<string,unknown>;
 if(typeof x.title!=="string"||!x.title.trim()||x.title.length>300||typeof x.url!=="string"||x.url.length>2048||typeof x.price!=="number"||!Number.isFinite(x.price)||x.price<=0||x.price>=1e10||typeof x.quantity!=="number"||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>100000||x.currency!==source.currency||typeof x.available!=="boolean"||typeof x.retail!=="boolean")throw new Error("Invalid listing fields");
 const url=new URL(x.url);if(url.protocol!=="https:"||url.username||url.password||url.port)throw new Error("Invalid listing URL");url.hash="";
 return {source_id:sourceId,listing_url:url.href,title:x.title.trim(),price:x.price,quantity:x.quantity,available:x.available,retail:x.retail,observed_at:new Date().toISOString()};
 });
 const unique=new Map(rows.map(x=>[x.listing_url+"|"+x.quantity,x]));
 if(!unique.size)return 0;
 const {error:write}=await db.from("market_listing_inbox").upsert([...unique.values()],{onConflict:"source_id,listing_url,quantity"});if(write)throw new Error("Unable to save listing batch");
 const {error:promote}=await db.rpc("record_verified_market_listings",{p_source:sourceId});if(promote)throw new Error("Unable to record verified observations");
 return unique.size;
}
