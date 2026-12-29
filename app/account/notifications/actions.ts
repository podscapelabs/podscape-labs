"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {revalidatePath} from "next/cache";
import {uuid} from "./vendor/thread";
const inbox="/account/notifications";
async function ownerContext(){
 const db=await customerSupabase();if(!db)return null;
 const {data:{user}}=await db.auth.getUser();return user?{db,user}:null;
}
export async function readInboxItem(id:string){
 if(!uuid.test(id))return {ok:false,error:"Invalid notification."};
 const ctx=await ownerContext();if(!ctx)return {ok:false,error:"Sign in to manage your inbox."};
 const {db,user}=ctx;
 const {error}=await db.from("member_notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",user.id).is("read_at",null);
 if(error)return {ok:false,error:"Could not mark this message read."};
 revalidatePath(inbox);revalidatePath("/app");return {ok:true};
}
export async function markNotificationRead(form:FormData){
 const result=await readInboxItem(String(form.get("id")||""));if(!result.ok)throw new Error(result.error);
}
export async function readAllInboxItems(){
 const ctx=await ownerContext();if(!ctx)return {ok:false,error:"Sign in to manage your inbox."};
 const {db,user}=ctx;
 const {error}=await db.from("member_notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null);
 if(error)return {ok:false,error:"Could not mark all messages read."};
 revalidatePath(inbox);revalidatePath("/app");return {ok:true};
}
export async function dismissInboxItem(id:string){
 if(!uuid.test(id))return {ok:false,error:"Invalid notification."};
 const ctx=await ownerContext();if(!ctx)return {ok:false,error:"Sign in to manage your inbox."};
 const {db,user}=ctx;const now=new Date().toISOString();
 // Soft dismissal preserves the unique delivery key and conversation history.
 const {error}=await db.from("member_notifications").update({dismissed_at:now,read_at:now}).eq("id",id).eq("user_id",user.id).is("dismissed_at",null);
 if(error)return {ok:false,error:"Could not remove this message."};
 revalidatePath(inbox);revalidatePath("/app");return {ok:true};
}
