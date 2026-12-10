"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getWritableSupabaseAdmin } from "@/lib/supabase-admin";

import { sendAccessMail } from "@/lib/customer-auth/access-mail";

function normalizeEmail(value: FormDataEntryValue | null) {
  return String(value || "").trim().toLowerCase().slice(0, 254);
}

export async function addEarlyAccessTester(formData: FormData) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const email = normalizeEmail(formData.get("email"));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/admin/early-access?error=invalid");
  try {
    const db = getWritableSupabaseAdmin();
    if (!db) throw new Error("Storage unavailable");
    const { error } = await db.from("early_access_testers").upsert({ email, active: true }, { onConflict: "email" });
    if (error) throw error;
  } catch { redirect("/admin/early-access?error=save"); }
  revalidatePath("/admin/early-access");
  const sent = await sendAccessMail(email, "You’re in! Welcome to PodScape", "Your Early Access request has been approved! Create your account using this approved email address at https://www.podscapelabs.com/account/sign-up. Verify your email to finish registration.");
  redirect(sent ? "/admin/early-access?added=1" : "/admin/early-access?added=1&mail=failed");
}

export async function revokeEarlyAccessTester(formData: FormData) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const email = normalizeEmail(formData.get("email"));
  if (!email) redirect("/admin/early-access?error=invalid");
  try {
    const db = getWritableSupabaseAdmin();
    if (!db) throw new Error("Storage unavailable");
    const { error } = await db.from("early_access_testers").update({ active: false }).eq("email", email);
    if (error) throw error;
  } catch { redirect("/admin/early-access?error=save"); }
  revalidatePath("/admin/early-access");
  redirect("/admin/early-access?revoked=1");
}

export async function resendEarlyAccessInvitation(formData: FormData) {
 if (!(await isAdminAuthenticated())) redirect("/admin");
 const email=normalizeEmail(formData.get("email"));
 const db=getWritableSupabaseAdmin();
 if(!db||!email)redirect("/admin/early-access?error=save");
 const {data,error}=await db.from("early_access_testers").select("active").eq("email",email).maybeSingle();
 if(error||!data?.active)redirect("/admin/early-access?error=save");
 const sent=await sendAccessMail(email,"Your PodScape Early Access invitation","Your email is approved. Create your account at https://www.podscapelabs.com/account/sign-up using this email address.");
 redirect(sent?"/admin/early-access?mail=sent":"/admin/early-access?mail=failed");
}
