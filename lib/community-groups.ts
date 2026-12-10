import "server-only";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export type CommunityGroup={id:string;name:string;href:string;description:string;category:string;image_url:string;position:number;published:boolean};
export async function getCommunityGroups(owner=false):Promise<CommunityGroup[]|null>{
 const db=getSupabaseAdmin();if(!db)return null;
 let q=db.from("podscape_community_groups").select("id,name,href,description,category,image_url,position,published").order("position").order("name");
 if(!owner)q=q.eq("published",true);
 const {data,error}=await q;return error?null:data as CommunityGroup[];
}