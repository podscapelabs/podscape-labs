import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {voteGuide} from "./helpfulness";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlatformShell } from "@/components/PlatformShell";
import { getGuideRecord } from "@/lib/guide-store";
import { getSpeciesRecords } from "@/lib/species-store";
import { speciesDisplayName, speciesScientificName } from "@/data/species";
import GuideReader from "./GuideReader";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = await getGuideRecord((await params).slug);
  return { title: guide ? `${guide.title} | Podscape Field Guide` : "Field Guide article", description: guide?.summary, robots: { index: false, follow: false } };
}
export default async function GuideArticle({ params }: { params: Promise<{ slug: string }> }) {
  const guide = await getGuideRecord((await params).slug);
  if (!guide) notFound();
  const records = await getSpeciesRecords();
  const related = guide.relatedSpeciesSlugs.flatMap(slug => {
    const record = records.find(candidate => candidate.slug === slug && !candidate.archivedAt);
    return record ? [{ slug: record.slug, name: speciesDisplayName(record), scientific: speciesScientificName(record) }] : [];
  });
  const db=await customerSupabase(),admin=getSupabaseAdmin();
  const user=db?(await db.auth.getUser()).data.user:null;
  const [yes,no,mine]=await Promise.all([
   admin?admin.from("guide_helpfulness_votes").select("guide_id",{count:"exact",head:true}).eq("guide_id",guide.id).eq("helpful",true):null,
   admin?admin.from("guide_helpfulness_votes").select("guide_id",{count:"exact",head:true}).eq("guide_id",guide.id).eq("helpful",false):null,
   db&&user?db.from("guide_helpfulness_votes").select("helpful").eq("guide_id",guide.id).eq("user_id",user.id).maybeSingle():null
  ]);
  const feedback=guide.status==="published"?<section aria-label="Guide helpfulness" style={{margin:"20px auto",maxWidth:640,padding:16}}><h2>Was this guide helpful?</h2>{yes&&!yes.error&&no&&!no.error?<p>{yes.count||0} helpful · {no.count||0} not helpful</p>:null}{user?<form action={voteGuide} style={{display:"flex",gap:8,flexWrap:"wrap"}}><input type="hidden" name="slug" value={guide.slug}/><button data-ps-action="secondary" name="vote" value="yes" aria-pressed={mine?.data?.helpful===true}>👍 Yes</button><button data-ps-action="secondary" name="vote" value="no" aria-pressed={mine?.data?.helpful===false}>👎 No</button>{mine?.data?<button data-ps-action="secondary" name="vote" value="remove">Remove vote</button>:null}</form>:<p>Sign in to vote.</p>}</section>:null;
  return <PlatformShell>{guide.coverPermission&&guide.coverImage?<figure style={{maxWidth:760,margin:"16px auto",overflow:"hidden",borderRadius:16}}><img src={guide.coverImage} alt={guide.coverAlt||guide.title} style={{display:"block",width:"100%",maxHeight:360,objectFit:"cover"}}/>{guide.coverCredit?<figcaption style={{padding:8,fontSize:12}}>Photo: {guide.coverCredit}</figcaption>:null}</figure>:null}<GuideReader title={guide.title} summary={guide.summary || ""} category={guide.category} author={guide.authorName||"PodScape Labs"} publishedDate={guide.publishedAt?new Date(guide.publishedAt).toLocaleDateString("en-CA",{dateStyle:"medium"}):undefined} date={new Date(guide.updatedAt).toLocaleDateString("en-CA", { dateStyle: "medium" })} sections={guide.sections.map(section => ({id:section.id,heading:section.heading,body:section.body,imageUrl:section.imagePermission&&section.imageCredit&&section.imageAlt?section.imageUrl:undefined,imageAlt:section.imageAlt,imageCredit:section.imageCredit,imageProductUrl:section.imageProductUrl}))} caution={guide.caution} related={related}/>{feedback}</PlatformShell>;
}
