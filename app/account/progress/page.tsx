import { redirect } from "next/navigation";
import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {getSpeciesRecords} from "@/lib/species-store";
import { customerSupabase } from "@/lib/customer-auth/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {familyCategories} from "@/lib/achievement-engine/library";
import {milestoneTitle} from "@/lib/achievement-engine/names";
import AchievementPortal from "./AchievementPortal";


export const dynamic = "force-dynamic";
export default async function ProgressPage({searchParams}:{searchParams:Promise<{view?:string;q?:string}>}) {
  const params=await searchParams;
  const query=typeof params.q==="string"?params.q.trim().slice(0,100):"";
  const view=params.view==="mastery"?"mastery":params.view==="achievements"||query?"achievements":"";
  const db = await customerSupabase();
  if (!db) redirect("/account/login");
  const {data:{user}} = await db.auth.getUser();
  if (!user) redirect("/account/login");

  // Reconcile tracked actions into permanent, one-time achievement unlocks.
  // This privileged operation can only be invoked server-side for the signed-in user.
  const admin = getSupabaseAdmin();
  const recordsPromise=getSpeciesRecords();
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
  const records=await recordsPromise;
  const achievementCatalog=collectionAchievementCatalog(records,new Set(earned.keys()));
  const legacyObserver = earned.get("field_observer");
  if (legacyObserver && !earned.has("ledger_five_species")) earned.set("ledger_five_species",legacyObserver);

  const rarityPromise=admin&&earned.size?admin.from("universal_achievement_rarity").select("achievement_key,percentage,rarity").in("achievement_key",[...earned.keys()].filter(k=>k!=="field_observer")):null;
  const masteryPromise=admin?admin.rpc("search_achievement_mastery_families",{p_user_id:user.id,p_families:Object.keys(familyCategories),p_after_family:"",p_after_subject:"",p_limit:25,p_subjects:["account"]}):null;
  const [rarityRows,masteryResult,dynamicUnlocks]=await Promise.all([rarityPromise,masteryPromise,db.from("dynamic_achievement_unlocks").select("achievement_key,unlocked_at").eq("user_id",user.id)]);
  const rarityByKey=new Map((rarityRows?.data||[]).map(r=>[r.achievement_key,r]));
  const classified=achievementCatalog.filter(a=>earned.has(a.key)&&rarityByKey.has(a.key)).map(a=>({cohort:"keepers active in the last 90 days",title:a.title,percentage:Number(rarityByKey.get(a.key)!.percentage),rarity:String(rarityByKey.get(a.key)!.rarity)})).sort((a,b)=>a.percentage-b.percentage);
  const tracked=[{prefix:"ledger_",keys:["first","five","ten","twenty","fifty"],suffix:"_species",thresholds:[1,5,10,20,50],value:speciesViews,label:"Index Explorer"},{prefix:"collection_",keys:["first","three","five","ten","twenty","fifty","seventy_five","one_hundred"],suffix:"_species",thresholds:[1,3,5,10,20,50,75,100],value:collectionSpecies,label:"Collection Mastery"}];
  const mastery=tracked.map(f=>({title:f.label,total:f.keys.length,earned:f.keys.filter(k=>earned.has(f.prefix+k+f.suffix)).length}));
  if(masteryResult){
    const result=masteryResult;
    if(!result.error)for(const row of result.data||[]){
      const title=milestoneTitle({key:"",family:row.family_key,subjectId:"account",threshold:1,version:1,exp:0,evidence:"keeper-reported"}).split(" · ")[0];
      mastery.push({title,total:Number(row.total_tiers),earned:Number(row.earned_tiers)});
    }
  }
  const nearby=tracked.flatMap(f=>f.keys.map((k,i)=>({entry:achievementCatalog.find(a=>a.key===f.prefix+k+f.suffix),target:f.thresholds[i],value:f.value}))).filter(x=>x.entry&&!x.entry.hidden&&!earned.has(x.entry.key)&&x.value!=null&&x.value>0&&x.value<x.target).map(x=>({title:x.entry!.title,value:x.value!,target:x.target})).sort((a,b)=>b.value/b.target-a.value/a.target).slice(0,3);
  const dynamicKeys=(dynamicUnlocks.data||[]).map(a=>a.achievement_key);
  const unlockedByKey=new Map((dynamicUnlocks.data||[]).map(a=>[a.achievement_key,a.unlocked_at]));
  const speciesSubjects=new Set<string>();
  const dynamicBadges:{key:string;title:string;description:string;unlockedAt:string}[]=[];
  const labels=new Map(records.map(r=>[r.id,r.commonName]));
  const dynamicRarityRows:{achievement_key:string;percentage:number;rarity:string}[]=[];
  if(admin)for(let i=0;i<dynamicKeys.length;i+=100){
    const keys=dynamicKeys.slice(i,i+100);
    const [defs,rarity]=await Promise.all([admin.from("dynamic_achievement_definitions").select("achievement_key,family_key,subject_id,threshold,exp,version,evidence").in("achievement_key",keys),admin.from("dynamic_achievement_rarity").select("achievement_key,percentage,rarity").in("achievement_key",keys)]);
    for(const r of rarity.data||[])dynamicRarityRows.push({achievement_key:r.achievement_key,percentage:Number(r.percentage),rarity:String(r.rarity)});
    for(const d of defs.data||[]){
      const unlockedAt=unlockedByKey.get(d.achievement_key);
      if(!unlockedAt)continue;
      if(labels.has(d.subject_id))speciesSubjects.add(d.subject_id);
      dynamicBadges.push({key:d.achievement_key,title:milestoneTitle({key:d.achievement_key,family:d.family_key,subjectId:d.subject_id,threshold:Number(d.threshold),exp:d.exp,version:d.version,evidence:d.evidence},labels.get(d.subject_id)||d.subject_id),description:"Dynamic milestone earned",unlockedAt});
    }
  }
  const speciesMasteries=[...speciesSubjects].map(id=>({id,title:labels.get(id)||id}));
  const recent=achievementCatalog.filter(a=>earned.has(a.key)).sort((a,b)=>String(earned.get(b.key)).localeCompare(String(earned.get(a.key))))[0];
  const badgesByKey=new Map(dynamicBadges.map(b=>[b.key,b]));
  for(const r of dynamicRarityRows){const badge=badgesByKey.get(r.achievement_key);if(badge)classified.push({cohort:"keepers eligible for this milestone",title:badge.title,percentage:r.percentage,rarity:r.rarity});}
  classified.sort((a,b)=>a.percentage-b.percentage);
  const newestDynamic=dynamicBadges.sort((a,b)=>b.unlockedAt.localeCompare(a.unlockedAt))[0];
  const newest=newestDynamic&&(!recent||newestDynamic.unlockedAt>String(earned.get(recent.key)))?newestDynamic:recent;
  return <AchievementPortal view={view} query={query} scope={user.id} showcaseOptions={[...achievementCatalog.filter(a=>earned.has(a.key)).map(a=>({key:a.key,title:a.title})),...dynamicBadges.map(a=>({key:a.key,title:a.title}))]} speciesMasteries={speciesMasteries} classified={classified} nearby={nearby} mastery={mastery} exp={exp} level={level} count={new Set([...earned.keys(),...dynamicKeys].map(k=>k==="field_observer"?"ledger_five_species":k)).size} recent={newest?{title:newest.title,description:newest.description}:null}/>;
}
