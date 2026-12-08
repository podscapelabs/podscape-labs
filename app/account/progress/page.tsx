import { redirect } from "next/navigation";
import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {getSpeciesRecords} from "@/lib/species-store";
import { customerSupabase } from "@/lib/customer-auth/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import ProgressDashboard from "./ProgressDashboard";
import AchievementPortal from "./AchievementPortal";
import AchievementLibrary from "./AchievementLibrary";

export const dynamic = "force-dynamic";
export default async function ProgressPage() {
  const db = await customerSupabase();
  if (!db) redirect("/account/login");
  const {data:{user}} = await db.auth.getUser();
  if (!user) redirect("/account/login");

  // Reconcile tracked actions into permanent, one-time achievement unlocks.
  // This privileged operation can only be invoked server-side for the signed-in user.
  const admin = getSupabaseAdmin();
  let syncError = false;
  if (admin) {
    const [{error:legacyError},{error:extendedError},{error:collectionError},{error:featureError}] = await Promise.all([
      admin.rpc("sync_member_achievements",{p_user_id:user.id}),
      admin.rpc("reconcile_member_extended_achievements",{p_user_id:user.id}),
      admin.rpc("reconcile_member_collection_specialists",{p_user_id:user.id}),
      admin.rpc("reconcile_member_new_feature_achievements",{p_user_id:user.id})
    ]);
    if (legacyError||extendedError||collectionError||featureError) {
      syncError = true;
      console.error("Achievement reconciliation failed",legacyError?.code||extendedError?.code||collectionError?.code||featureError?.code);
    }
  } else {
    syncError = true;
  }

  const [{data:progress},{data:achievements,error:achievementsError},{count:speciesViews},{count:collectionSpecies},{count:puzzleCount,error:puzzleCountError},{data:rewardRules,error:rewardRulesError}] = await Promise.all([
    db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
    db.from("member_achievements").select("achievement_key,unlocked_at").eq("user_id",user.id),
    db.from("member_species_views").select("species_id", {count:"exact",head:true}).eq("user_id",user.id),
    db.from("member_species_collection").select("species_id", {count:"exact",head:true}).eq("user_id",user.id),
    db.from("member_puzzle_completions").select("puzzle_id", {count:"exact",head:true}).eq("user_id",user.id),
    db.from("achievement_reward_rules").select("achievement_key,exp"),
  ]);
  const rewardMap=new Map<string,number>((rewardRules||[]).map(rule=>[rule.achievement_key,Number(rule.exp)]));
  if(rewardRulesError) console.error("Achievement reward registry unavailable",rewardRulesError.code);
  const exp = Math.max(0,Number(progress?.total_exp||0));
  const level = Math.floor(Math.sqrt(exp/100))+1;
  const earned = new Map((achievements||[]).map(item=>[item.achievement_key,item.unlocked_at]));
  const achievementCatalog=collectionAchievementCatalog(await getSpeciesRecords(),new Set(earned.keys()));
  const legacyObserver = earned.get("field_observer");
  if (legacyObserver && !earned.has("ledger_five_species")) earned.set("ledger_five_species",legacyObserver);

  const rarityRows=admin&&earned.size?await admin.from("universal_achievement_rarity").select("achievement_key,percentage,rarity").in("achievement_key",[...earned.keys()].filter(k=>k!=="field_observer")):null;
  const rarityByKey=new Map((rarityRows?.data||[]).map(r=>[r.achievement_key,r]));
  const classified=achievementCatalog.filter(a=>earned.has(a.key)&&rarityByKey.has(a.key)).map(a=>({title:a.title,percentage:Number(rarityByKey.get(a.key)!.percentage),rarity:String(rarityByKey.get(a.key)!.rarity)})).sort((a,b)=>a.percentage-b.percentage);
  const tracked=[{prefix:"ledger_",keys:["first","five","ten","twenty","fifty"],suffix:"_species",thresholds:[1,5,10,20,50],value:speciesViews,label:"Index Explorer"},{prefix:"collection_",keys:["first","three","five","ten","twenty","fifty","seventy_five","one_hundred"],suffix:"_species",thresholds:[1,3,5,10,20,50,75,100],value:collectionSpecies,label:"Collection Mastery"}];
  const mastery=tracked.map(f=>({title:f.label,total:f.keys.length,earned:f.keys.filter(k=>earned.has(f.prefix+k+f.suffix)).length}));
  const nearby=tracked.flatMap(f=>f.keys.map((k,i)=>({entry:achievementCatalog.find(a=>a.key===f.prefix+k+f.suffix),target:f.thresholds[i],value:f.value}))).filter(x=>x.entry&&!x.entry.hidden&&!earned.has(x.entry.key)&&x.value!=null&&x.value>0&&x.value<x.target).map(x=>({title:x.entry!.title,value:x.value!,target:x.target})).sort((a,b)=>b.value/b.target-a.value/a.target).slice(0,3);
  const recent=achievementCatalog.filter(a=>earned.has(a.key)).sort((a,b)=>String(earned.get(b.key)).localeCompare(String(earned.get(a.key))))[0];
  return <><AchievementPortal scope={user.id} showcaseOptions={achievementCatalog.filter(a=>earned.has(a.key)).map(a=>({key:a.key,title:a.title}))} classified={classified} nearby={nearby} mastery={mastery} exp={exp} level={level} count={new Set([...earned.keys()].map(k=>k==="field_observer"?"ledger_five_species":k)).size} recent={recent?{title:recent.title,description:recent.description}:null}/><div id="achievement-library"><AchievementLibrary/><details><summary>Original achievement dashboard</summary><ProgressDashboard exp={exp} level={level}
    levelStart={100*(level-1)**2} levelEnd={100*level**2}
    error={Boolean(achievementsError)||syncError}
    discoveries={speciesViews??0} collectionSpecies={collectionSpecies??0} puzzleCompletions={puzzleCountError?null:puzzleCount??0}
    achievements={achievementCatalog.map(entry=>({
      ...entry, exp:rewardMap.get(entry.key)??entry.exp, unlockedAt:earned.get(entry.key)||null,
    }))}/></details></div></>;
}
