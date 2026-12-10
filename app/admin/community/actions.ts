"use server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getWritableSupabaseAdmin} from "@/lib/supabase-admin";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
const desk="/admin/community";
export async function saveGroup(form:FormData){
 if(!await isAdminAuthenticated())redirect("/admin");
 const val=(k:string)=>String(form.get(k)||"").trim();
 const id=val("id"),name=val("name"),href=val("href"),image_url=val("image_url"),description=val("description"),category=val("category"),position=Number(val("position"));
 let valid=false;try{const u=new URL(href);valid=u.protocol==="https:"&&["facebook.com","www.facebook.com","m.facebook.com"].includes(u.hostname)&&u.pathname.startsWith("/groups/")&&u.pathname.length>8&&!u.username&&!u.password;if(image_url){const img=new URL(image_url);valid=valid&&img.protocol==="https:"&&!img.username&&!img.password}}catch{}
 if(!valid||!name||name.length>100||description.length>300||category.length>60||href.length>1000||image_url.length>1000||!Number.isInteger(position)||position<0||position>9999||(id&&!/^[0-9a-f-]{36}$/i.test(id)))redirect(desk+"?error=invalid");
 const db=getWritableSupabaseAdmin();if(!db)redirect(desk+"?error=storage");
 const row={name,href,image_url,description,category,position,published:form.get("published")==="on"};
 const result=id?await db.from("podscape_community_groups").update(row).eq("id",id):await db.from("podscape_community_groups").insert(row);
 if(result.error)redirect(desk+"?error=storage");
 revalidatePath("/community");revalidatePath(desk);redirect(desk+"?saved=1");
}
export async function removeGroup(form:FormData){
 if(!await isAdminAuthenticated())redirect("/admin");
 const id=String(form.get("id")||"");if(!/^[0-9a-f-]{36}$/i.test(id))redirect(desk+"?error=invalid");
 const db=getWritableSupabaseAdmin();if(!db)redirect(desk+"?error=storage");
 const {error}=await db.from("podscape_community_groups").delete().eq("id",id);
 if(error)redirect(desk+"?error=storage");revalidatePath("/community");revalidatePath(desk);redirect(desk+"?saved=1");
}