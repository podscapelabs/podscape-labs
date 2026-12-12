import "server-only";
import { approvedPhotoLinks, memberPhotoLink } from "@/lib/member-photo-link";
import { customerSupabase } from "@/lib/customer-auth/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type Photo={id:string;species_id:string;storage_path:string;credit_type:string;credit_name:string;moderation_status:string;contribution_consent:boolean;user_id:string;created_at:string};
export type GalleryPhoto={id:string;url:string;credit:string;status:string;mine:boolean};
export async function getSpeciesPhotoGallery(speciesId:string):Promise<GalleryPhoto[]>{
  const db=getSupabaseAdmin();
  if(!db)return [];
  const customer=await customerSupabase();
  const user=customer?(await customer.auth.getUser()).data.user:null;
  // These are deliberately separate queries; private photos are never exposed to unrelated members.
  const [publicResult,mineResult]=await Promise.all([
    db.from("member_species_photos").select("id,species_id,storage_path,credit_type,credit_name,moderation_status,contribution_consent,user_id,created_at").eq("species_id",speciesId).eq("moderation_status","approved").eq("contribution_consent",true).order("created_at",{ascending:false}).limit(24),
    user?db.from("member_species_photos").select("id,species_id,storage_path,credit_type,credit_name,moderation_status,contribution_consent,user_id,created_at").eq("species_id",speciesId).eq("user_id",user.id).order("created_at",{ascending:false}).limit(25):Promise.resolve({data:[]}),
  ]);
  const photos=new Map<string,Photo>();
  for(const photo of [...(publicResult.data||[]),...(mineResult.data||[])] as Photo[])photos.set(photo.id,photo);
  return (await Promise.all([...photos.values()].map(async photo=>{
    const approved = photo.moderation_status==="approved" && photo.contribution_consent;
    if(!approved && (!user || user.id!==photo.user_id))return null;
    const url = await memberPhotoLink(photo.storage_path,approved?"approved":`owner:${photo.user_id}`);
    if(!url)return null;
    return {id:photo.id,url,credit:photo.credit_type==="anonymous"?"Anonymous keeper":photo.credit_name||"PodScape Keeper",status:photo.moderation_status,mine:photo.user_id===user?.id};
  }))).filter((photo):photo is GalleryPhoto=>Boolean(photo));
}

/** Approved gallery thumbnails only; never include private or pending uploads. */
export async function getApprovedSpeciesThumbnails(ids:string[]):Promise<Record<string,string>> {
  const db=getSupabaseAdmin();
  if(!db || !ids.length)return {};
  const {data}=await db.from("member_species_photos").select("species_id,storage_path")
    .in("species_id",ids).eq("moderation_status","approved").eq("contribution_consent",true)
    .order("created_at",{ascending:false}).limit(1000);
  const paths=new Map<string,string>();
  for(const row of data||[])if(!paths.has(row.species_id))paths.set(row.species_id,row.storage_path);
  const links=await approvedPhotoLinks([...paths.values()]);
  return Object.fromEntries([...paths].map(([id,path])=>[id,links.get(path)||""]));
}
