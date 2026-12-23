"use server";
import {revalidatePath} from "next/cache";
import {vendorThread} from "./context";
import {previewMessages,uuid} from "./thread";
export async function sendVendorMessage(vendor:string,keeper:string,body:string,requestId:string){
 if(typeof body!=="string"||!body.trim()||body.trim().length>1500||!uuid.test(requestId))return "Enter a message of up to 1,500 characters.";
 const thread=await vendorThread(vendor,keeper);
 if(!thread)return "This conversation is unavailable.";
 if(previewMessages())return "Preview delivery is local to your browser.";
 const common={body:body.trim(),href:thread.href,event_key:thread.prefix+thread.userId+":"+requestId};
 const {error}=await thread.admin.from("member_notifications").upsert([
  {...common,user_id:thread.userId,title:"You · "+thread.name,read_at:new Date().toISOString()},
  {...common,user_id:thread.recipient,title:thread.isVendor?thread.name:"Keeper enquiry · "+thread.name}
 ],{onConflict:"user_id,event_key",ignoreDuplicates:true});
 if(error)return "Message could not be sent. Try again.";
 revalidatePath("/account/notifications");return "";
}
