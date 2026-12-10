"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";

const desk="/admin/feedback";
type FeedbackRecipient={id:string;user_id:string;page_path:string;category:string};
async function notifyResolved(db:NonNullable<ReturnType<typeof getSupabaseAdmin>>,items:FeedbackRecipient[],note=""){
 if(!items.length)return true;
 const {error}=await db.from("member_notifications").upsert(items.map(item=>({
  user_id:item.user_id,event_key:"feedback_resolved:"+item.id,title:"Your feedback has been resolved!",
  body:"Thank you for submitting your feedback! We've resolved your "+(item.category==="bug"?"bug report":item.category==="idea"?"idea submission":"feedback")+" from "+item.page_path+". "+(note?note+" ":"")+"If you encounter any further issues, please submit new feedback directly from the affected page. Happy keeping!",
  href:item.page_path.startsWith("/")&&!item.page_path.startsWith("//")&&!item.page_path.includes("\\")?item.page_path:"/app"
 })),{onConflict:"user_id,event_key",ignoreDuplicates:true});
 return !error;
}
export async function updateFeedbackStatus(form:FormData){
 if(!await isAdminAuthenticated())redirect("/admin");
 const id=String(form.get("id")||"");
 const status=String(form.get("status")||"");
 const resolutionNote=String(form.get("resolution_note")||"").trim();
 const owner_note=String(form.get("owner_note")||"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(id)||!["new","reviewing","resolved"].includes(status)||owner_note.length>1000||resolutionNote.length>1000)
  redirect(desk+"?notice=invalid");
 const db=getSupabaseAdmin();
 if(!db)redirect(desk+"?notice=unavailable");
 const {data,error}=await db.from("member_feedback")
  .update({status,owner_note,updated_at:new Date().toISOString()}).eq("id",id).select("id,user_id,page_path,category").maybeSingle();
 if(error||!data)redirect(desk+"?notice=unavailable");
 const notified=status!=="resolved"||await notifyResolved(db,[data],resolutionNote);
 revalidatePath(desk);revalidatePath("/app");
 redirect(desk+"?notice="+(notified?"updated":"notification-failed"));
}

export async function resolveSelectedFeedback(form:FormData){
 if(!await isAdminAuthenticated())redirect("/admin");
 const ids=[...new Set(form.getAll("feedbackIds").map(String))];
 if(!ids.length||ids.length>50||ids.some(id=>!/^[0-9a-f-]{36}$/i.test(id)))redirect(desk+"?notice=invalid");
 const db=getSupabaseAdmin();if(!db)redirect(desk+"?notice=unavailable");
 const {data,error}=await db.from("member_feedback").update({status:"resolved",updated_at:new Date().toISOString()}).in("id",ids).select("id,user_id,page_path,category");
 if(error)redirect(desk+"?notice=unavailable");
 const notified=await notifyResolved(db,data||[]);
 revalidatePath(desk);revalidatePath("/app");redirect(desk+"?notice="+(notified?"updated":"notification-failed"));
}
