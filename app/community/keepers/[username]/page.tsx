import {notFound,redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {sharingKeys,parseKeeperPrivacy,validKeeperUsername} from "@/lib/keeper-profile";
import {keeperSpecies,projectKeeperProfile,demoKeeperProfile} from "@/lib/keeper-profile-server";
import {masteryAlbum,type Colony,type Observation,type Unlock} from "@/lib/achievement-engine/mastery-album";
import {forecastRetirement,type RewardEvent} from "@/lib/achievement-engine/reward-retirement";
import {KeeperProfileView} from "../KeeperProfileView";
export const dynamic="force-dynamic";
export const metadata={title:"Keeper profile | PodScape",robots:{index:false,follow:false}};
export default async function KeeperProfilePage({params}:{params:Promise<{username:string}>}){
 const {username}=await params,own=username==="me",preview=process.env.VERCEL_ENV==="preview";
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)redirect("/account/login");
 if(preview&&username.startsWith("demo-")){
  const profile=demoKeeperProfile(username.slice(5),await keeperSpecies());if(!profile)notFound();
  return <KeeperProfileView profile={profile} own={false} preview demo/>;
 }
 if(!own){
  if(preview||!validKeeperUsername(username))notFound();
  const result=await getSupabaseAdmin()?.rpc("read_public_keeper",{p_username:username});
  if(!result||result.error||!result.data||typeof result.data.username!=="string")notFound();
  return <KeeperProfileView profile={projectKeeperProfile(result.data,await keeperSpecies())} own={false} preview={false} demo={false}/>;
 }
 // Only the signed-in owner can inspect their private profile. Every private
 // table query is scoped to this verified member; do not use the service client.
 async function readAll<T>(query:(offset:number)=>PromiseLike<{data:T[]|null;error:unknown}>):Promise<T[]|null>{
  const rows:T[]=[];for(let offset=0;;offset+=500){const r=await query(offset);if(r.error)return null;const batch=r.data||[];rows.push(...batch);if(batch.length<500)return rows;}
 }
 const admin=getSupabaseAdmin();
 const [name,privacy,wishlist,colonies,progress,unlocks,species,verified,rewards]=await Promise.all([
  db.from("customer_profiles").select("display_name").eq("id",user.id).maybeSingle(),
  db.from("customer_profiles").select(sharingKeys.join(",")).eq("id",user.id).maybeSingle(),
  readAll<{species_id:string}>(offset=>db.from("member_species_wishlist").select("species_id").eq("user_id",user.id).order("species_id").range(offset,offset+499)),
  readAll<Colony>(offset=>db.from("keeper_enclosures").select("species_id,quantity,status,acquired_on,created_at,is_archived").eq("user_id",user.id).order("id").range(offset,offset+499)),
  db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
  readAll<Unlock>(offset=>db.from("dynamic_achievement_unlocks").select("achievement_key,unlocked_at").eq("user_id",user.id).order("achievement_key").range(offset,offset+499)),
  keeperSpecies(),
  admin?admin.rpc("read_mastery_verified_progress",{p_user_id:user.id}):null,
  preview?readAll<RewardEvent>(offset=>db.from("member_progress_events").select("event_key,exp_delta,source").eq("user_id",user.id).order("id").range(offset,offset+499)):Promise.resolve(null)
 ]);
 const mastered=colonies&&unlocks?masteryAlbum({art:[],colonies,observations:[],unlocks,legacy:[],indexViews:0,verifiedObservations:verified&&!verified.error?(verified.data||[]) as Observation[]:null}).seals.filter(seal=>seal.earned===seal.total).map(seal=>seal.id):null;
 const collection=colonies?.filter(c=>!c.is_archived&&c.quantity>0&&c.status!=="planning"&&c.status!=="no-longer-kept").map(c=>c.species_id)??null;
 const actualExp=progress.error?null:Number(progress.data?.total_exp||0);
 const forecast=actualExp!==null&&rewards?forecastRetirement(actualExp,rewards):null;
 const profile=projectKeeperProfile({username:name.data?.display_name,wishlist:wishlist?.map(x=>x.species_id)??null,collection,exp:forecast?.balanced?forecast.projected:actualExp,mastery:mastered},species);
 const usernameValid=typeof name.data?.display_name==="string"&&validKeeperUsername(name.data.display_name);
 return <KeeperProfileView profile={profile} own preview={preview} demo={false} privacy={parseKeeperPrivacy(privacy.data)} userId={user.id} usernameValid={usernameValid} privacyAvailable={!!privacy.data&&!privacy.error} unavailable={!!(name.error||!wishlist||!colonies||progress.error||!unlocks||(!preview&&(privacy.error||!verified||verified.error)))}/>;
}
