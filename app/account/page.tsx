import {RankingNameSettings} from "@/components/RankingNameSettings";
import {PushNotificationSettings} from "@/components/PushNotificationSettings";
import {pushConfigured} from "@/lib/push-delivery";
import {CurrencyPreference,UnitPreferences} from "@/components/CurrencyPreference";
import Link from "next/link";
import {redirect} from "next/navigation";
import {CustomerAccountForm} from "@/components/CustomerAccountForm";
import {signOutCustomer,saveShippingAddress,removeShippingAddress} from "./actions";
import {customerSupabase} from "@/lib/customer-auth/server";
import {AppearancePreference} from "@/components/AppearancePreference";
import {InstallPodscape} from "@/components/InstallPodscape";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import styles from "./account-dashboard.module.css";
import AccountPortal from "./AccountPortal";
export const dynamic="force-dynamic";
export default async function CustomerAccountPage({searchParams}:{searchParams:Promise<{verified?:string;view?:string;q?:string;shippingStatus?:string}>}){
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account/login");
 const [profileResult,progressResult,notificationResult,owner,params]=await Promise.all([
 db.from("customer_profiles").select("display_name,created_at").eq("id",user.id).maybeSingle(),
 db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
 db.from("member_notifications").select("title").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle(),
 isAdminAuthenticated(),searchParams]);
 const profile=profileResult.data;
 const addressResult=params.view==="shipping"?await db.from("member_shipping_addresses").select("recipient,address_line1,address_line2,city,region,postal_code,country").eq("user_id",user.id).maybeSingle():null;
 const address=addressResult?.data;
 const fields=[["recipient","Recipient name","name",120,true],["address_line1","Street address","address-line1",200,true],["address_line2","Apartment / unit","address-line2",200,false],["city","City","address-level2",120,true],["region","Province / state","address-level1",120,false],["postal_code","Postal / ZIP code","postal-code",32,false],["country","Country","country-name",100,true]] as const;
 const shipping=<div className={styles.panel}><p>Your saved address is private and is not automatically shared with vendors.</p>{params.shippingStatus?<p role="status">{params.shippingStatus==="saved"?"Address saved.":params.shippingStatus==="removed"?"Address removed.":params.shippingStatus==="invalid"?"Complete the required fields.":"Unable to save your changes. Please try again."}</p>:null}{addressResult?.error?<p role="alert">Shipping information is temporarily unavailable.</p>:<><form action={saveShippingAddress} className={styles.shippingForm}>{fields.map(([key,label,autocomplete,maxLength,required])=><label key={key}>{label}<input name={key} autoComplete={autocomplete} maxLength={maxLength} required={required} defaultValue={address?.[key]||""}/></label>)}<button data-ps-action="primary" type="submit">Save address</button></form>{address?<form action={removeShippingAddress}><button className={styles.signout} type="submit">Remove saved address</button></form>:null}</>}</div>;

 const preferences=<div className={styles.panel}><AppearancePreference/><CurrencyPreference scope={user.id}/><UnitPreferences scope={user.id}/><p><Link href="/app?onboarding=1">Replay welcome tour and choose a starter layout →</Link></p><InstallPodscape variant="settings"/><RankingNameSettings/><h3>Notifications</h3><PushNotificationSettings publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY||""} enabled={pushConfigured()&&owner}/></div>;
 const security=<div className={styles.panel}><h3>Account security</h3><p>{user.email_confirmed_at?"Your email is verified.":"Your email is not verified."}</p><Link href="/account/change-password">Change password →</Link><Link href="/account/forgot-password">Password recovery →</Link></div>;
 const signout=<form action={signOutCustomer}><button data-ps-action="secondary" type="submit" className={styles.signout}>Sign out</button></form>;
 const personal=<div className={styles.panel}><p className={styles.label}>Username</p><CustomerAccountForm kind="profile" initialName={profile?.display_name||""}/><p className={styles.label}>Email</p><p>{user.email}</p></div>;
 return <AccountPortal scope={user.id} name={profile?.display_name||"Keeper"} joined={new Date(profile?.created_at||user.created_at).toLocaleDateString("en-CA",{month:"long",year:"numeric"})} exp={Math.max(0,Number(progressResult.data?.total_exp||0))} confirmed={Boolean(user.email_confirmed_at)} owner={owner} notification={notificationResult.data?.title??null} preferences={preferences} personal={personal} security={security} shipping={shipping} signout={signout} appearance={<AppearancePreference/>} view={params.view==="preferences"||params.view==="personal"||params.view==="security"||params.view==="shipping"?params.view:""} query={typeof params.q==="string"?params.q.trim().slice(0,100):""} verified={params.verified==="1"}/>;
}
