import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {milestoneFamilies} from "@/lib/achievement-engine/families";
import {expandMilestones} from "@/lib/achievement-engine/milestones";
import {milestoneTitle} from "@/lib/achievement-engine/names";
import {getSpeciesRecords} from "@/lib/species-store";
import {PreviewMessages} from "./vendor/PreviewMessages";
import {previewMessages} from "./vendor/thread";
import Link from "next/link";
import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {WorkspaceHeader} from "@/components/PodscapeWorkspaceUI";
import {markNotificationRead} from "./actions";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export default async function Notifications({searchParams}:{searchParams:Promise<{view?:string;category?:string}>}){
 const {view:requested,category:selected}=await searchParams;
 const categories=["all","notifications","achievements","messages"];
 const category=categories.includes(selected||"")?selected!:"all";
 const inboxUrl=(v:string,c:string)=>"/account/notifications?view="+v+"&category="+c;
 const view=requested==="read"||requested==="unread"?requested:"all";
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account/login");
 let query=db.from("member_notifications").select("id,event_key,title,body,href,created_at,read_at").eq("user_id",user.id).order("created_at",{ascending:false});
 const achievementPattern="achievement\\_unlocked:%";
 if(category==="achievements")query=query.like("event_key",achievementPattern);
 if(category==="messages")query=query.like("event_key","message:%");
 if(category==="notifications")query=query.not("event_key","like",achievementPattern).not("event_key","like","message:%");
 if(view==="read")query=query.not("read_at","is",null);
 if(view==="unread")query=query.is("read_at",null);
 const {data,error}=await query.limit(100);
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
 return <main className={styles.page}><Link href="/account">← My Account</Link><WorkspaceHeader section="MY ACCOUNT" title="Inbox" description="Updates that matter to your hobby."/>
 
 <nav aria-label="Inbox categories" style={{display:"flex",gap:16,flexWrap:"wrap"}}>{categories.map(c=><Link key={c} href={inboxUrl(view,c)} aria-current={c===category?"page":undefined}>{c==="all"?"All activity":c[0].toUpperCase()+c.slice(1)}</Link>)}</nav>
 <nav aria-label="Inbox filters" style={{display:"flex",gap:16,flexWrap:"wrap"}}>{["all","unread","read"].map(filter=><Link key={filter} aria-current={view===filter?"page":undefined} href={inboxUrl(filter,category)}>{filter[0].toUpperCase()+filter.slice(1)}</Link>)}<Link href="/account?view=preferences">Notification settings</Link></nav>
 {previewMessages()&&view!=="unread"&&(category==="all"||category==="messages")&&<PreviewMessages user={user.id} empty={!error&&!data?.length}/>}
 {error?<p role="alert">Your inbox is temporarily unavailable.</p>:!data?.length&&previewMessages()&&(category==="messages"||category==="all")&&view!=="unread"?null:!data?.length?<article className={styles.card}><h2>{view==="read"?"No read messages":view==="unread"?"No unread messages":"You’re all caught up."}</h2><p>No entries match these filters.</p></article>:data.map(n=>{const unlock=n.event_key.startsWith("achievement_unlocked:");const achievement=unlock?details.get(n.event_key.slice(prefix.length)):undefined;return <article className={styles.card} key={n.id}><small>{n.read_at?"Read":"New"} · {new Date(n.created_at).toLocaleDateString("en-CA")}</small><h2>{achievement?.title||n.title}</h2><p>{achievement?.description||n.body}</p><Link href={n.href}>{unlock?"View My Progress":"View details"} →</Link>{!n.read_at&&<form action={markNotificationRead}><input type="hidden" name="id" value={n.id}/><button type="submit">Mark read</button></form>}</article>})}
 </main>
}
