import Link from "next/link";
import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {demoKeepers,keeperSpecies,demoKeeperProfile} from "@/lib/keeper-profile-server";
import {validKeeperUsername,type KeeperDirectoryRow} from "@/lib/keeper-profile";
import {PortalShell} from "@/components/PortalShell";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import styles from "./keepers.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Keepers | PodScape",robots:{index:false,follow:false}};
export default async function KeepersPage({searchParams}:{searchParams:Promise<{q?:string;view?:string;page?:string}>}){
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)redirect("/account/login");
 const params=await searchParams, q=typeof params.q==="string"?params.q.trim().replace(/^@/,"").slice(0,24):"",wish=params.view==="wishlists",page=Math.max(1,Math.min(10000,Math.floor(Number(params.page)||1)));
 const preview=process.env.VERCEL_ENV==="preview";
 const admin=getSupabaseAdmin();
 const result=preview?null:await admin?.rpc("list_public_keepers",{p_query:q,p_wishlists:wish,p_offset:(page-1)*24});
 const rows:KeeperDirectoryRow[]=preview?demoKeepers.filter(r=>r.username.toLowerCase().includes(q.toLowerCase())&&(!wish||r.wishlist)):Array.isArray(result?.data)?result.data.filter((r:KeeperDirectoryRow)=>validKeeperUsername(r.username)):[];
 const species=await keeperSpecies();
 const link=(view:boolean,p=1)=>"/community/keepers?"+new URLSearchParams({q,view:view?"wishlists":"all",page:String(p)});
 return <main className={styles.page}><Link className={styles.back} href="/community">← Community</Link>
 <PortalShell title="Keepers" icon="community" description="Discover fellow keepers and the species on their wishlists." shortcuts={null} search={<form className={styles.search} data-portal-search-field action="/community/keepers"><PodscapeLineIcon name="search"/><input name="q" type="search" maxLength={25} placeholder="Search usernames…" aria-label="Find a keeper by username" defaultValue={q}/><input type="hidden" name="view" value={wish?"wishlists":"all"}/><button type="submit" aria-label="Search keepers"><PodscapeLineIcon name="arrow-right"/></button></form>}/>
 <div className={styles.myProfile}><span><strong>Your keeper profile</strong><small>Choose what you want to share.</small></span><Link data-ps-action="secondary" href="/community/keepers/me">My profile →</Link></div>
 <nav className={styles.tabs} aria-label="Keeper directory filters"><Link href={link(false)} aria-current={!wish?"page":undefined}>All keepers</Link><Link href={link(true)} aria-current={wish?"page":undefined}>Public wishlists</Link></nav>
 {preview&&<p className={styles.notice}>Preview · sample keepers only. No real member profiles have been published.</p>}
 {!preview&&(!result||result.error)?<p role="status">The keeper directory is not available yet.</p>:<><div className={styles.directory}>{rows.slice(0,24).map(r=>{const art=r.wishlist?(preview?demoKeeperProfile(r.username,species)?.wishlist||[]:species.filter(s=>r.wishlist_ids?.includes(s.id))).slice(0,3):[];return <Link key={r.username} className={styles.keeperCard} href={"/community/keepers/"+(preview?"demo-"+r.username:r.username)}><span className={styles.avatar} aria-hidden="true">{r.username.slice(0,2).toUpperCase()}</span><span className={styles.keeperName}><strong>@{r.username}</strong><small>{[r.wishlist?"Wishlist":"",r.collection?"Collection":"",r.mastery?"Mastery":"",r.progress?"Keeper level":""].filter(Boolean).join(" · ")||"Keeper profile"}</small>{art.length>0&&<span className={styles.wishlistPreview} aria-label="Wishlist preview">{art.map(s=>s.image?<img key={s.id} src={s.image} alt={s.name} loading="lazy"/>:<span key={s.id}>{s.name}</span>)}</span>}</span><PodscapeLineIcon name="arrow-right"/></Link>})}</div>
 {!rows.length&&<p className={styles.notice}>{q?"No matching keepers.":"No public profiles yet."} {q&&<Link href="/community/keepers">Clear search</Link>}</p>}
 {!preview&&(page>1||rows.length>24)&&<nav className={styles.actions} aria-label="Directory pages">{page>1&&<Link href={link(wish,page-1)}>← Previous</Link>}{rows.length>24&&<Link href={link(wish,page+1)}>Next →</Link>}</nav>}</>}
 </main>;
}
