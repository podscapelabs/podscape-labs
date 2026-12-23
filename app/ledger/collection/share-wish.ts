"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {requireCustomerPreviewAccess} from "@/lib/customer-auth/access";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {revalidatePath} from "next/cache";
export async function shareWish(speciesId:string,shared:boolean){
 await requireCustomerPreviewAccess();
 if(typeof speciesId!=="string"||!speciesId||speciesId.length>120||typeof shared!=="boolean")return false;
 if(process.env.VERCEL_ENV==="preview")return false;
 const db=await customerSupabase(),admin=getSupabaseAdmin();
 const user=db?(await db.auth.getUser()).data.user:null;
 if(!admin||!user?.email_confirmed_at)return false;
 const row={user_id:user.id,species_id:speciesId};
 const result=shared?await admin.from("shared_species_wishes").upsert(row,{onConflict:"user_id,species_id",ignoreDuplicates:true}):await admin.from("shared_species_wishes").delete().match(row);
 if(result.error)return false;
 revalidatePath("/ledger","layout");return true;
}
