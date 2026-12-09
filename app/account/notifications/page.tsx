import Link from "next/link";
import {redirect} from "next/navigation";
import {customerSupabase} from "@/lib/customer-auth/server";
import {WorkspaceHeader} from "@/components/PodscapeWorkspaceUI";
import {markNotificationRead} from "./actions";
import styles from "@/app/ledger/requests/requests.module.css";
export const dynamic="force-dynamic";
export default async function Notifications({searchParams}:{searchParams:Promise<{view?:string}>}){
 const requested=(await searchParams).view;
 const view=requested==="read"||requested==="unread"?requested:"all";
 const db=await customerSupabase();if(!db)redirect("/account/login");
 const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account/login");
 let query=db.from("member_notifications").select("id,title,body,href,created_at,read_at").eq("user_id",user.id).order("created_at",{ascending:false});
 if(view==="read")query=query.not("read_at","is",null);
 if(view==="unread")query=query.is("read_at",null);
 const {data,error}=await query.limit(100);
 return <main className={styles.page}><Link href="/account">← My Account</Link><WorkspaceHeader section="MY ACCOUNT" title="Inbox" description="Updates that matter to your hobby."/>
 
 <nav aria-label="Inbox filters" style={{display:"flex",gap:16,flexWrap:"wrap"}}>{["all","unread","read"].map(filter=><Link key={filter} aria-current={view===filter?"page":undefined} href={"/account/notifications?view="+filter}>{filter[0].toUpperCase()+filter.slice(1)}</Link>)}<Link href="/account?view=preferences">Notification settings</Link></nav>
 {error?<p role="alert">Your inbox is temporarily unavailable.</p>:!data?.length?<article className={styles.card}><h2>{view==="read"?"No read messages":view==="unread"?"No unread messages":"You’re all caught up."}</h2><p>Updates about your species requests will appear here.</p></article>:data.map(n=><article className={styles.card} key={n.id}><small>{n.read_at?"Read":"New"} · {new Date(n.created_at).toLocaleDateString("en-CA")}</small><h2>{n.title}</h2><p>{n.body}</p><Link href={n.href}>View species →</Link>{!n.read_at&&<form action={markNotificationRead}><input type="hidden" name="id" value={n.id}/><button type="submit">Mark read</button></form>}</article>)}
 </main>
}
