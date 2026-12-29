import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {speciesDisplayName} from "@/data/species";
import {PortalShell} from "@/components/PortalShell";
import styles from "./wishlist.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Shared wishlist | PodScape",robots:{index:false,follow:false}};
export default async function SharedWishlist({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))notFound();
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)redirect("/account/login");
 const admin=getSupabaseAdmin();if(!admin)notFound();
 const ownPreview=process.env.VERCEL_ENV==="preview"&&user.id===id;
 if(process.env.VERCEL_ENV==="preview"&&!ownPreview)notFound();
 let {data,error}=await admin.rpc("read_shared_wishlist",{p_user_id:id});
 if((error||!data)&&ownPreview){
  const [profile,wishes]=await Promise.all([db.from("customer_profiles").select("display_name").eq("id",id).maybeSingle(),db.from("member_species_wishlist").select("species_id").eq("user_id",id)]);
  if(profile.error||wishes.error)notFound();
  const name=String(profile.data?.display_name||"Keeper");data={name:name.includes("@")?"Keeper":name,species_ids:(wishes.data||[]).map(w=>w.species_id)};error=null;
 }
 if(error||!data||typeof data.name!=="string"||!Array.isArray(data.species_ids))notFound();
 const ids=new Set(data.species_ids.filter((x:unknown)=>typeof x==="string"));
 const records=(await getSpeciesRecords()).filter(r=>r.kind==="species"&&r.status==="published"&&!r.archivedAt&&ids.has(r.id)).sort((a,b)=>speciesDisplayName(a).localeCompare(speciesDisplayName(b)));
 return <main className={styles.page}><PortalShell title={data.name+"'s wishlist"} icon="heart" description={records.length+" species"+(ownPreview?" · private preview":"")} search={null} shortcuts={null}/>
 <div className={styles.grid}>{records.map(r=><Link key={r.id} href={"/ledger/"+r.slug}>{r.image?<img src={r.image} alt="" loading="lazy"/>:null}<strong>{speciesDisplayName(r)}</strong></Link>)}</div>{!records.length&&<p>No species on this wishlist yet.</p>}
 {user.id===id&&<Link href="/account?view=privacy">Manage wishlist privacy →</Link>}</main>
}
