import type { Metadata } from "next";
import Link from "next/link";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import { PlatformShell } from "@/components/PlatformShell";
import { guideCategories, isGuideActive } from "@/data/guides";
import {getIndexDisplayRecords} from "@/lib/species-store";
import {speciesDisplayName,isSpeciesRecordActive} from "@/data/species";
import {GuideWorkspace} from "./GuideWorkspace";
import {customerSupabase} from "@/lib/customer-auth/server";
import { getGuideRecords } from "@/lib/guide-store";
import styles from "./field-guide-home.module.css";
import { PodscapeLineIcon, type PodscapeIconName } from "@/components/PodscapeLineIcon";

export const metadata: Metadata = { title: "Field Guide | PodScape Labs", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const topicMarks: PodscapeIconName[] = ["book", "home", "leaf", "droplet", "manager", "shop", "bin", "note"];
const urlFor = (category?: string, query?: string, view?: string) => {
  const params = new URLSearchParams();
  if (category) params.set("topic", category);
  if (query) params.set("q", query);
  if (view) params.set("view", view);
  return `/field-guide${params.size ? `?${params.toString()}` : ""}#all-guides`;
};

export default async function FieldGuidePage({ searchParams }: { searchParams: Promise<{ topic?: string; q?: string; view?: string }> }) {
  const { topic = "", q = "", view = "" } = await searchParams;
  const [records,db,species]=await Promise.all([getGuideRecords(),customerSupabase(),getIndexDisplayRecords()]);
  const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
  const guides = records.filter(isGuideActive).filter((guide) => guide.status === "published");
  const filtered = guides.filter((guide) => (!topic || guide.category === topic) && (!q || `${guide.title} ${guide.summary} ${guide.category}`.toLowerCase().includes(q.toLowerCase())));
  const browsing = Boolean(topic || q || view === "all");
  const visibleGuides = filtered;
  return <PlatformShell><div className={styles.page}><div className={styles.wrap}>
    <PortalShell title="Field Guide" icon="book" description="Practical care and husbandry resources." search={<form data-portal-search-field action="/field-guide" method="get" role="search" aria-label="Search guides"><PodscapeLineIcon name="search"/><input name="q" type="search" aria-label="Search guides" placeholder="Search guides…" defaultValue={q}/><button type="submit" aria-label="Search guides"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="field-guide" scope={user?.id||"guest"} label="Field Guide shortcuts" defaults={["all","Getting Started","Housing","Substrate","Moisture","Feeding"]} features={[
     {id:"all",label:"All Guides",icon:"book",href:urlFor(undefined,undefined,"all")},
     ...guideCategories.map((category,i)=>({id:category,label:category,icon:topicMarks[i]||"book",href:urlFor(category)})),
     {id:"index",label:"Index",icon:"leaf",href:"/ledger"},{id:"manager",label:"Manager",icon:"manager",href:"/keeper"}
    ]}/>}/>
    {!browsing?<><GuideWorkspace depthOptions={species.filter(r=>isSpeciesRecordActive(r)&&r.kind==="species"&&r.status==="published").map(r=>({id:r.id,name:speciesDisplayName(r),depth:r.substrateDepth||""})).sort((a,b)=>a.name.localeCompare(b.name))} scope={user?.id||"guest"} guides={guides.map(({id,slug,title,summary,category,updatedAt,coverImage,coverPermission})=>({id,slug,title,summary,category,updatedAt,image:coverPermission?coverImage:undefined}))}/></>:<>
    <nav className={styles.filters} aria-label="Filter guide topics"><Link data-ps-action="filter" aria-current={!topic?"page":undefined} className={`${styles.filter} ${!topic ? styles.selected : ""}`} href={urlFor(undefined, q, "all")}>All Topics</Link>{guideCategories.map((category) => <Link data-ps-action="filter" aria-current={topic===category?"page":undefined} className={`${styles.filter} ${topic === category ? styles.selected : ""}`} href={urlFor(category, q)} key={category}>{category}</Link>)}</nav>
    <section className={styles.section} id="all-guides"><div className={styles.heading}><h2>{topic || q ? "Matching Guides" : view === "all" ? "Complete Guide Library" : "Latest Guides"}</h2>{browsing ? <Link href="/field-guide#all-guides">Clear filters →</Link> : <span className={styles.latestHint}>Recently updated</span>}</div>{visibleGuides.length ? <div className={styles.guides}>{visibleGuides.map((guide) => <Link href={`/field-guide/${guide.slug}`} className={styles.guide} key={guide.id}><span className={styles.guideArt} aria-hidden="true">{guide.coverPermission&&guide.coverImage?<img src={guide.coverImage} alt="" loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}}/>:<PodscapeLineIcon name={topicMarks[guideCategories.indexOf(guide.category as typeof guideCategories[number])] || "book"} />}</span><div><small>{guide.category}</small><h3>{guide.title}</h3><p>{guide.summary}</p></div><span className={styles.arrow} aria-hidden="true">→</span></Link>)}</div> : <p className={styles.empty}>{topic === "Species" && !q ? "Species-specific care guides are being prepared. Explore the Index for species profiles in the meantime." : "No published guides match your search yet. Try another topic."}{topic === "Species" && !q ? <> <Link href="/ledger">Explore the Index →</Link></> : null}</p>}</section></>}
  </div></div></PlatformShell>;
}
