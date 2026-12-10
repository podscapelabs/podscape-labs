"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getGuideRecord} from "@/lib/guide-store";
import {revalidatePath} from "next/cache";
export async function voteGuide(form:FormData){
 const slug=String(form.get("slug")||"").slice(0,100),vote=form.get("vote");
 if(vote!=="yes"&&vote!=="no"&&vote!=="remove")return;
 const guide=await getGuideRecord(slug);if(!guide||guide.status!=="published")return;
 const db=await customerSupabase();if(!db)return;
 const {data:{user}}=await db.auth.getUser();if(!user)return;
 const result=vote==="remove"?await db.from("guide_helpfulness_votes").delete().eq("guide_id",guide.id).eq("user_id",user.id):await db.from("guide_helpfulness_votes").upsert({guide_id:guide.id,user_id:user.id,helpful:vote==="yes",updated_at:new Date().toISOString()});
 if(result.error)throw new Error("Unable to save your vote. Please try again.");
 revalidatePath("/field-guide/"+slug);
}
