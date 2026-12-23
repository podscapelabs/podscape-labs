import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {SocialWishlist} from "./SocialWishlist";
export async function SpeciesWishlistPanel({species,user,wished}:{species:string;user:string;wished:boolean}){
 const admin=getSupabaseAdmin(),preview=process.env.VERCEL_ENV==="preview";
 let available=false,shared=false,names:string[]=[];
 if(admin&&!preview){
  const [others,own]=await Promise.all([admin.from("shared_species_wishes").select("user_id").eq("species_id",species).neq("user_id",user).order("user_id").limit(100),admin.from("shared_species_wishes").select("species_id").eq("user_id",user).eq("species_id",species).maybeSingle()]);
  if(!others.error&&!own.error){
   available=true;shared=!!own.data;
   const ids=(others.data||[]).map(row=>row.user_id);
   if(ids.length){const result=await admin.from("customer_profiles").select("display_name").in("id",ids);available=!result.error;names=(result.data||[]).map(row=>String(row.display_name||"").trim()).filter(name=>name&&!name.includes("@")).sort((a,b)=>a.localeCompare(b))}
  }
 }
 return <SocialWishlist {...{species,user,wished,shared,names,preview,available}}/>;
}
