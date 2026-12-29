import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {milestoneFamilies} from "@/lib/achievement-engine/families";
import {expandMilestones} from "@/lib/achievement-engine/milestones";
import {milestoneTitle} from "@/lib/achievement-engine/names";
import {getSpeciesRecords} from "@/lib/species-store";
import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {rewardFits} from "@/lib/achievement-engine/reward-retirement";
import {feedbackResolution,feedbackTitle} from "@/lib/inbox/feedback";
import {isRetainedNotification,safeInboxHref,type InboxItem,type InboxCategory,type InboxView} from "@/lib/inbox/model";
import {previewMessages,uuid} from "./vendor/thread";
import Inbox from "./Inbox";
export const dynamic="force-dynamic";
export default async function Notifications({searchParams}:{searchParams:Promise<{view?:string;category?:string}>}){
 const {view:requested,category:selected}=await searchParams;
 const categories:InboxCategory[]=["all","notifications","achievements","messages"];
 const category=categories.includes(selected as InboxCategory)?selected as InboxCategory:"all";
 const view:InboxView=requested==="read"||requested==="unread"?requested:"all";
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account/login");
 const base="id,event_key,title,body,href,created_at,read_at";
 const probe=await db.from("member_notifications").select("dismissed_at").eq("user_id",user.id).limit(1);
 const persistentDismissal=!probe.error;
 const data:InboxItem[]=[];let error=false;
 // Paginate rather than silently dropping older rows; retired events are excluded before display.
 for(let offset=0;;offset+=250){
  let query=db.from("member_notifications").select(persistentDismissal?base+",dismissed_at":base).eq("user_id",user.id);
  if(persistentDismissal)query=query.is("dismissed_at",null);
  const result=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+249);
  if(result.error){error=true;break}
  const rows=(result.data||[]) as unknown as InboxItem[];
  data.push(...rows.filter(n=>isRetainedNotification(n.event_key,n.href,k=>rewardFits(k,new Set()))));
  if(rows.length<250)break;
 }
 const feedbackIds=data.filter(n=>n.event_key.startsWith("feedback_resolved:")).map(n=>n.event_key.slice("feedback_resolved:".length)).filter(id=>uuid.test(id));
 const reports=new Map<string,string>();const admin=getSupabaseAdmin();
 if(admin)for(let i=0;i<feedbackIds.length;i+=100){
  const result=await admin.from("member_feedback").select("id,message").eq("user_id",user.id).in("id",feedbackIds.slice(i,i+100));
  if(!result.error)for(const item of result.data||[])reports.set(item.id,item.message);
 }
 const prefix="achievement_unlocked:";
 const keys=new Set<string>((data||[]).map(n=>String(n.event_key)).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length)));
 const details=new Map<string,{title:string;description:string}>();
 for(const badge of collectionAchievementCatalog([],keys))details.set(badge.key,badge);
 const dynamic=[...keys].filter(key=>key.startsWith("milestone:"));
 const records=dynamic.some(key=>key.split(":")[2]!=="account")?await getSpeciesRecords():[];
 const names=new Map(records.map(r=>[r.id,r.commonName]));
 for(const key of dynamic){
  const [,familyKey,encodedSubject]=key.split(":");
  const family=milestoneFamilies.find(f=>f.key===familyKey);
  if(!family||!encodedSubject)continue;
  let subject:string;
  try{subject=decodeURIComponent(encodedSubject)}catch{continue}
  if(!subject.trim())continue;
  const milestone=expandMilestones(family,subject).find(m=>m.key===key);
  if(!milestone)continue;
  const title=milestoneTitle(milestone,names.get(subject)||subject);
  const count=milestone.threshold.toLocaleString("en-CA");
  const value="CA$"+(milestone.threshold/100).toLocaleString("en-CA");
  const descriptions:Record<string,string>={
   collection_population:`Your recorded collection reached ${count} animals.`,
   species_population:`You recorded ${count} animals of this species across your bins.`,
   species_longevity:`A colony of this species stayed active for ${count} days.`,
   species_breeding:`You recorded breeding for this species on ${count} distinct days.`,
   collection_value_cad_cents:`Your estimated collection value reached ${value}.`,
   species_value_cad_cents:`Your estimated holdings of this species reached ${value}.`,
   species_colony_value_cad_cents:`One colony of this species reached an estimated value of ${value}.`,
   care_days:`You recorded care on ${count} distinct days.`,
   active_colony_count:`You reached ${count} active colonies.`,
   active_species_diversity:`Your active bins represented ${count} distinct species profiles.`
  };
  details.set(key,{title,description:descriptions[familyKey]||title});
 }
 const items=data.map(n=>{
  const unlock=n.event_key.startsWith(prefix);
  const achievement=unlock?details.get(n.event_key.slice(prefix.length)):undefined;
  const feedback=n.event_key.startsWith("feedback_resolved:")?feedbackResolution(n.body,reports.get(n.event_key.slice("feedback_resolved:".length))):undefined;
  return {...n,title:feedback?feedbackTitle:achievement?.title||n.title,body:achievement?.description||n.body,href:unlock?"/account/progress":safeInboxHref(n.href),feedback};
 });
 return <Inbox items={items} userId={user.id} persistentDismissal={persistentDismissal} preview={previewMessages()} initialCategory={category} initialView={view} error={error}/>;
}
