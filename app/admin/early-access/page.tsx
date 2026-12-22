import Link from "next/link";
import {redirect} from "next/navigation";
import {OwnerDeskHeader,OwnerDeskSection,OwnerDeskNotice} from "@/components/OwnerDeskFoundation";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {addEarlyAccessTester,revokeEarlyAccessTester,resendEarlyAccessInvitation} from "./actions";
import styles from "./early-access.module.css";

export const dynamic="force-dynamic";

const labels={missing:"Needs an account",pending:"Needs email verification",verified:"Verified",revoked:"Access revoked",unknown:"Status unavailable"} as const;
type Status=keyof typeof labels;
async function accountStatuses(db:NonNullable<ReturnType<typeof getSupabaseAdmin>>,emails:Set<string>){
 const matches=new Map<string,"pending"|"verified">();
 try{
  for(let page=1;matches.size<emails.size;page++){
   const {data,error}=await db.auth.admin.listUsers({page,perPage:200});
   if(error||!data)return null;
   for(const user of data.users){
    const email=user.email?.trim().toLowerCase();
    if(email&&emails.has(email))matches.set(email,user.email_confirmed_at?"verified":"pending");
   }
   if(data.users.length<200)break;
  }
  return matches;
 }catch{return null}
}

export default async function EarlyAccessManager({searchParams}:{searchParams:Promise<{added?:string;revoked?:string;error?:string;mail?:string;status?:string}>}){
 if(!(await isAdminAuthenticated()))redirect("/admin");
 const db=getSupabaseAdmin();
 const {data,error}=db?await db.from("early_access_testers").select("email,active,created_at").order("created_at",{ascending:false}):{data:null,error:new Error("Not configured")};
 const testers=data||[],params=await searchParams;
 const activeCount=testers.filter(t=>t.active).length;
 const accounts=db&&!error?await accountStatuses(db,new Set(testers.filter(t=>t.active).map(t=>t.email.trim().toLowerCase()))):null;
 const roster=testers.map(t=>({...t,status:(!t.active?"revoked":accounts?(accounts.get(t.email.trim().toLowerCase())||"missing"):"unknown") as Status}));
 const filter=params.status&&Object.hasOwn(labels,params.status)?params.status:"all";
 const visible=roster.filter(t=>filter==="all"||t.status===filter);
 return <main className={styles.page}>
  <OwnerDeskHeader area="Access" title="Early Access" description="Approve a tester’s email before registration. Every editing desk remains owner-only." icon="community"/>
  {params.added?<OwnerDeskNotice kind="success">Tester approved.{params.mail!=="failed"?" Invitation accepted for delivery.":""}</OwnerDeskNotice>:null}
  {params.mail==="failed"?<OwnerDeskNotice kind="error">Invitation could not be sent. Approval remains active; use Resend invitation.</OwnerDeskNotice>:null}
  {params.mail==="sent"?<OwnerDeskNotice kind="success">Invitation accepted for delivery.</OwnerDeskNotice>:null}
  {params.revoked?<OwnerDeskNotice kind="success">Tester access revoked.</OwnerDeskNotice>:null}
  {params.error?<OwnerDeskNotice kind="error">Unable to update tester access. Check the email and try again.</OwnerDeskNotice>:null}
  {error?<OwnerDeskNotice kind="error">The tester database is unavailable. Check the early-access migration.</OwnerDeskNotice>:null}
  <div className={styles.sections}>
   <OwnerDeskSection title="Approve a tester" description="Approve their registration email and automatically send an invitation.">
    <form action={addEarlyAccessTester} className={styles.form}>
     <label>Email address<input name="email" type="email" required maxLength={254} placeholder="friend@example.com" autoComplete="off"/></label>
     <button type="submit" disabled={Boolean(error)}>Approve email</button>
    </form>
    <p className={styles.help}>You can also manually share <a href="https://www.podscapelabs.com/early-access">podscapelabs.com/early-access</a>. Testers register with the email you approved.</p>
   </OwnerDeskSection>
   <OwnerDeskSection title="Approved testers" description={activeCount+" active · "+testers.length+" total"}>
    {accounts===null&&!error&&<OwnerDeskNotice kind="error">Account lookup is unavailable. Refresh to check registration status.</OwnerDeskNotice>}
    <nav aria-label="Filter tester roster" style={{display:"flex",gap:12,flexWrap:"wrap"}}>
     <Link href="/admin/early-access" aria-current={filter==="all"?"page":undefined}>All ({roster.length})</Link>
     {(Object.keys(labels) as Status[]).filter(k=>k!=="unknown"||!accounts).map(k=><Link key={k} href={"/admin/early-access?status="+k} aria-current={filter===k?"page":undefined}>{labels[k]} ({roster.filter(t=>t.status===k).length})</Link>)}
    </nav>
    {testers.length>0&&!visible.length?<p>No testers match this filter.</p>:null}
    {!error&&!testers.length?<p className={styles.help}>No testers yet. Add the first email above.</p>:null}
    <div className={styles.list}>
     {visible.map(t=><div className={styles.row} key={t.email}>
      <div className={styles.identity}><strong>{t.email}</strong><span>{labels[t.status]}</span></div>
      {t.active?<><form action={resendEarlyAccessInvitation}><input type="hidden" name="email" value={t.email}/><button type="submit" className={styles.secondary} disabled={Boolean(error)}>Resend invitation</button></form><form action={revokeEarlyAccessTester}><input type="hidden" name="email" value={t.email}/><button type="submit" className={styles.secondary} disabled={Boolean(error)}>Revoke access</button></form></>:<form action={addEarlyAccessTester}><input type="hidden" name="email" value={t.email}/><button type="submit" className={styles.secondary} disabled={Boolean(error)}>Re-approve</button></form>}
     </div>)}
    </div>
   </OwnerDeskSection>
  </div>
 </main>;
}
