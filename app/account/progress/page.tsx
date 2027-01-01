import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {speciesDisplayName} from "@/data/species";
import {getApprovedSpeciesThumbnails} from "@/lib/member-photo-gallery";
import {masteryAlbum,type Colony,type Observation,type Unlock} from "@/lib/achievement-engine/mastery-album";
import AchievementPortal from "./AchievementPortal";
import {forecastRetirement,type RewardEvent} from "@/lib/achievement-engine/reward-retirement";

export const dynamic="force-dynamic";
export const metadata={title:"My Progress | PodScape",robots:{index:false,follow:false}};
export default async function ProgressPage({searchParams}:{searchParams:Promise<{species?:string;q?:string;view?:string}>}){
 const db=await customerSupabase();
 if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/account/login");
 const params=await searchParams;
 const admin=getSupabaseAdmin();
 // Preview is a read-only projection: no sync/reconciliation calls, new unlocks,
 // EXP ledger changes, or schema writes. Historically earned keys remain authoritative.
 const [progress,views,metrics,records,verifiedMetrics]=await Promise.all([
  db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
  db.from("member_species_views").select("species_id",{count:"exact",head:true}).eq("user_id",user.id),
  admin?admin.rpc("read_achievement_progress",{p_user_id:user.id}):null,
  getSpeciesRecords(),
  admin?admin.rpc("read_mastery_verified_progress",{p_user_id:user.id}):null
 ]);
 const colonies:Colony[]=[],unlocks:Unlock[]=[],legacy:Unlock[]=[];
 let partial=!!(progress.error||views.error||!metrics||metrics.error);
 const rewardEvents:RewardEvent[]=[];let rewardError=false;
 // All direct table reads use the authenticated client and an explicit owner boundary.
 const readUnlocks=async(table:"dynamic_achievement_unlocks"|"member_achievements",target:Unlock[])=>{
  for(let offset=0;;offset+=500){
   const result=await db.from(table).select("achievement_key,unlocked_at").eq("user_id",user.id).order("achievement_key").range(offset,offset+499);
   if(result.error){partial=true;break}
   const rows=(result.data||[]) as Unlock[];target.push(...rows);if(rows.length<500)break;
  }
 };
 await Promise.all([readUnlocks("dynamic_achievement_unlocks",unlocks),readUnlocks("member_achievements",legacy),(async()=>{
  for(let offset=0;;offset+=500){
   const result=await db.from("member_progress_events").select("event_key,exp_delta,source").eq("user_id",user.id).order("id").range(offset,offset+499);
   if(result.error){rewardError=true;break}
   const rows=(result.data||[]) as RewardEvent[];rewardEvents.push(...rows);if(rows.length<500)break;
  }
 })(),(async()=>{
  for(let offset=0;;offset+=500){
   const result=await db.from("keeper_enclosures").select("species_id,quantity,status,acquired_on,created_at,is_archived").eq("user_id",user.id).order("id").range(offset,offset+499);
   if(result.error){partial=true;break}
   const rows=(result.data||[]) as Colony[];colonies.push(...rows);if(rows.length<500)break;
  }
 })()]);
 const published=records.filter(r=>r.kind==="species"&&r.status==="published");
 const thumbs=await getApprovedSpeciesThumbnails(published.filter(r=>!r.image).map(r=>r.id)).catch(()=>({} as Record<string,string>));
 const art=published.map(r=>({id:r.id,name:speciesDisplayName(r),image:r.image||thumbs[r.id]||null,imagePositionX:r.image?r.imagePositionX:50,imagePositionY:r.image?r.imagePositionY:50,imageZoom:r.image?r.imageZoom:1}));
 const album=masteryAlbum({art,colonies,observations:(metrics?.data||[]) as Observation[],unlocks,legacy,indexViews:views.count||0,verifiedObservations:verifiedMetrics&&!verifiedMetrics.error?(verifiedMetrics.data||[]) as Observation[]:null});
 const query=typeof params.q==="string"?params.q.trim().slice(0,100):"";
 const selected=typeof params.species==="string"?album.seals.find(s=>s.id===params.species):undefined;
 const actualExp=progress.error?null:Math.max(0,Number(progress.data?.total_exp||0));
 const forecast=actualExp===null||rewardError?null:forecastRetirement(actualExp,rewardEvents);
 const view=params.view==="collection"||query?"collection":params.view==="milestones"?"milestones":"";
 return <AchievementPortal exp={actualExp} actualExp={actualExp} retirementExp={forecast?.balanced?forecast.retiredExp:0} retirementUnavailable={actualExp!==null&&(!forecast||!forecast.balanced)} seals={album.seals} keeper={album.keeper} selected={selected} query={query} partial={partial} view={view}/>;
}
