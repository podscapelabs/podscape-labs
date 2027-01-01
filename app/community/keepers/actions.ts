"use server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {requireCustomerPreviewAccess} from "@/lib/customer-auth/access";
import {validKeeperPrivacy,validKeeperUsername} from "@/lib/keeper-profile";
import {revalidatePath} from "next/cache";
export async function saveKeeperPrivacy(value:unknown){
 if(process.env.VERCEL_ENV==="preview"||!validKeeperPrivacy(value))return false;
 const db=await customerSupabase();if(!db)return false;
 const {data:{user}}=await db.auth.getUser();if(!user?.email_confirmed_at)return false;
 await requireCustomerPreviewAccess({user});
 if(value.keeper_profile_public){const {data:profile,error}=await db.from("customer_profiles").select("display_name").eq("id",user.id).maybeSingle();if(error||typeof profile?.display_name!=="string"||!validKeeperUsername(profile.display_name))return false;}
 const {data,error}=await db.from("customer_profiles").update(value).eq("id",user.id).select("id").maybeSingle();
 if(error||!data)return false;
 revalidatePath("/account");revalidatePath("/community/keepers");revalidatePath("/community/keepers/[username]","page");revalidatePath("/account/wishlist/[id]","page");return true;
}
