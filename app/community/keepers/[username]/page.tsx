import {notFound,redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {sharingKeys,parseKeeperPrivacy,validKeeperUsername,earnedMasteryIds} from "@/lib/keeper-profile";
import {keeperSpecies,projectKeeperProfile,demoKeeperProfile} from "@/lib/keeper-profile-server";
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
 // Only the signed-in owner can inspect their private profile. No privileged fallback.
 const [name,privacy,wishlist,collection,progress,unlocks,species]=await Promise.all([
  db.from("customer_profiles").select("display_name").eq("id",user.id).maybeSingle(),
  db.from("customer_profiles").select(sharingKeys.join(",")).eq("id",user.id).maybeSingle(),
  db.from("member_species_wishlist").select("species_id").eq("user_id",user.id),
  db.from("keeper_enclosures").select("species_id").eq("user_id",user.id).eq("is_archived",false).gt("quantity",0).not("status","in","(planning,no-longer-kept)"),
  db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
  (async()=>{const keys:string[]=[];for(let offset=0;;offset+=500){const r=await db.from("dynamic_achievement_unlocks").select("achievement_key").eq("user_id",user.id).order("achievement_key").range(offset,offset+499);if(r.error)return null;keys.push(...(r.data||[]).map(x=>x.achievement_key));if((r.data||[]).length<500)return keys;}})(),
  keeperSpecies()
 ]);
 const profile=projectKeeperProfile({username:name.data?.display_name,wishlist:wishlist.error?null:(wishlist.data||[]).map(x=>x.species_id),collection:collection.error?null:(collection.data||[]).map(x=>x.species_id),exp:progress.error?null:progress.data?.total_exp||0,mastery:unlocks?earnedMasteryIds(unlocks):null},species);
 return <KeeperProfileView profile={profile} own preview={preview} demo={false} privacy={parseKeeperPrivacy(privacy.data)} userId={user.id} unavailable={!!(name.error||wishlist.error||collection.error||progress.error||!unlocks||(!preview&&privacy.error))}/>;
}
