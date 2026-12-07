import {PushNotificationSettings} from "@/components/PushNotificationSettings";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {pushConfigured} from "@/lib/push-delivery";
import Link from "next/link";
import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {WorkspaceHeader} from "@/components/PodscapeWorkspaceUI";
import {markNotificationRead} from "./actions";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export default async function Notifications(){
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account/login");
 const {data,error}=await db.from("member_notifications").select("id,title,body,href,created_at,read_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
 return <main className={styles.page}><Link href="/account">← My Account</Link><WorkspaceHeader section="MY ACCOUNT" title="Notifications" description="Updates that matter to your hobby."/>
 <PushNotificationSettings publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY||""} enabled={pushConfigured()&&await isAdminAuthenticated()}/>
 {error?<p role="alert">Your inbox is temporarily unavailable.</p>:!data?.length?<p>You&apos;re all caught up.</p>:data.map(n=><article className={styles.card} key={n.id}><small>{n.read_at?"Read":"New"} · {new Date(n.created_at).toLocaleDateString("en-CA")}</small><h2>{n.title}</h2><p>{n.body}</p><Link href={n.href}>View species →</Link>{!n.read_at&&<form action={markNotificationRead}><input type="hidden" name="id" value={n.id}/><button type="submit">Mark read</button></form>}</article>)}
 </main>
}
