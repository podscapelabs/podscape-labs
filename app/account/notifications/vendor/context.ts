import "server-only";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {requireCustomerPreviewAccess} from "@/lib/customer-auth/access";
import {threadHref,uuid} from "./thread";

export async function vendorThread(vendorId:string,keeperId?:string){
 await requireCustomerPreviewAccess();
 if(!uuid.test(vendorId)||(keeperId&&!uuid.test(keeperId)))return null;
 const client=await customerSupabase(),admin=getSupabaseAdmin();
 const user=client?(await client.auth.getUser()).data.user:null;
 if(!user?.email_confirmed_at||!admin)return null;
 const {data:vendor}=await admin.from("vendor_profiles").select("business_name,user_id").eq("id",vendorId).eq("status","approved").maybeSingle();
 if(!vendor?.user_id)return null;
 const keeper=keeperId||user.id;
 const isVendor=user.id===vendor.user_id;
 if(keeper===vendor.user_id||(!isVendor&&keeper!==user.id))return null;
 const href=threadHref(vendorId,keeper);
 // Include the linked vendor account in the key so relinking never transfers a conversation.
 const prefix="message:"+vendor.user_id+":"+keeper+":"+vendorId+":";
 const {data:rows,error}=await admin.from("member_notifications").select("id,event_key,body,created_at").eq("user_id",user.id).like("event_key",prefix+"%").order("created_at",{ascending:false}).limit(100);
 if(error||(isVendor&&!rows?.length))return null;
 return {admin,userId:user.id,recipient:isVendor?keeper:vendor.user_id,keeper,vendorId,name:String(vendor.business_name),isVendor,href,prefix,rows:(rows||[]).reverse()};
}
