"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {revalidatePath} from "next/cache";
export async function setWishlistVisibility(value:boolean){
 if(typeof value!=="boolean")return false;
 const db=await customerSupabase();if(!db)return false;
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)return false;
 const {data,error}=await db.from("customer_profiles").update({wishlist_public:value}).eq("id",user.id).select("id").maybeSingle();
 if(error||!data)return false;
 revalidatePath("/account");revalidatePath("/account/wishlist/"+user.id);return true;
}
