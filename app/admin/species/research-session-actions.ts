"use server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
type Kind="market"|"care"|"combined";
function scope(kind:Kind,speciesId:string|null){if(!["market","care","combined"].includes(kind)||speciesId!==null&&!/^[a-zA-Z0-9_-]{1,150}$/.test(speciesId))throw Error("Invalid research scope");return kind+":"+(speciesId||"batch")}
async function database(){if(!await isAdminAuthenticated())throw Error("Unauthorized");const db=getSupabaseAdmin();if(!db)throw Error("Research storage unavailable");return db}
export async function loadResearchSession(kind:Kind,speciesId:string|null){const db=await database();const {data,error}=await db.from("owner_research_sessions").select("raw_input,revision,status,updated_at").eq("scope_key",scope(kind,speciesId)).maybeSingle();if(error)throw Error("Unable to load research session");return data}
export async function saveResearchSession(kind:Kind,speciesId:string|null,raw:string,revision:number,issues:string[]=[]){const db=await database();const key=scope(kind,speciesId);if(typeof raw!=="string"||new TextEncoder().encode(raw).length>2000000||!Number.isInteger(revision)||revision<0||!Array.isArray(issues)||issues.length>1000||issues.some(x=>typeof x!=="string"||x.length>2000))throw Error("Invalid research draft");const fields={raw_input:raw,review_issues:issues,status:issues.length?"review":"draft",updated_at:new Date().toISOString(),revision:revision+1};const result=revision===0?await db.from("owner_research_sessions").insert({...fields,scope_key:key,species_id:speciesId,kind}).select("revision").single():await db.from("owner_research_sessions").update(fields).eq("scope_key",key).eq("revision",revision).select("revision").maybeSingle();if(result.error||!result.data)throw Error("Research session changed or could not be saved. Reload before overwriting.");return result.data.revision as number}

export async function changeResearchSessionStatus(form:FormData){const db=await database();const id=String(form.get("id")||""),status=String(form.get("status")||""),revision=Number(form.get("revision"));if(!/^[0-9a-f-]{36}$/i.test(id)||!["archived","completed","draft"].includes(status)||!Number.isInteger(revision)||revision<1)throw Error("Invalid session update");const {data,error}=await db.from("owner_research_sessions").update({status,revision:revision+1,updated_at:new Date().toISOString()}).eq("id",id).eq("revision",revision).select("id").maybeSingle();if(error||!data)throw Error("Session changed; reload before updating.");const {revalidatePath}=await import("next/cache");revalidatePath("/admin/species")}

export async function archiveResearchSubmission(kind:Kind,speciesId:string,raw:string){
 const db=await database();
 scope(kind,speciesId);
 if(!speciesId||typeof raw!=="string"||!raw.trim()||new TextEncoder().encode(raw).length>2000000)throw Error("Invalid research submission");
 const {data:record,error:recordError}=await db.from("species_records").select("id").eq("id",speciesId).maybeSingle();
 if(recordError||!record)throw Error("Species record not found");
 const {error}=await db.from("owner_research_archive").insert({kind,species_id:speciesId,raw_input:raw});
 if(error)throw Error("Unable to archive original research. Keep your input and retry.");
}
