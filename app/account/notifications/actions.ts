"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {revalidatePath} from "next/cache";
export async function markNotificationRead(form:FormData){
 const db=await customerSupabase();if(!db)throw new Error("Inbox unavailable");
 const {data:{user}}=await db.auth.getUser();if(!user)throw new Error("Sign in required");
 const id=String(form.get("id")||"");
 const {error}=await db.from("member_notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",user.id);
 if(error)throw new Error("Could not update notification");
 revalidatePath("/account/notifications");
}
