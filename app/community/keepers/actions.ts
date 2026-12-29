"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {validKeeperPrivacy} from "@/lib/keeper-profile";
import {revalidatePath} from "next/cache";
export async function saveKeeperPrivacy(value:unknown){
 if(process.env.VERCEL_ENV==="preview"||!validKeeperPrivacy(value))return false;
 const db=await customerSupabase();if(!db)return false;
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)return false;
 const {data,error}=await db.from("customer_profiles").update(value).eq("id",user.id).select("id").maybeSingle();
 if(error||!data)return false;
 revalidatePath("/account");revalidatePath("/community/keepers");revalidatePath("/account/wishlist/[id]","page");return true;
}
