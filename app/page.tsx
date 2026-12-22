import {guestIndexEnabled} from "@/lib/guest-index";
import type {Metadata} from "next";
import Link from "next/link";
import {ThemeToggle} from "@/components/ThemeToggle";
import {MaintenanceMemberAccess} from "@/components/MaintenanceMemberAccess";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {customerSupabase} from "@/lib/customer-auth/server";
import {testerAccessStatus} from "@/lib/customer-auth/access";
import styles from "./pod-access.module.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={
 title:"Pod Access | PodScape Early Access",
 description:"PodScape is opening in stages. Invited beta testers can sign in or create an account while the public launch is being prepared.",
};

export default async function PodAccessPage(){
 const db=await customerSupabase();
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 const verifiedEmail=user?.email_confirmed_at?user.email?.trim().toLowerCase():undefined;
 const approved=verifiedEmail?(await testerAccessStatus(verifiedEmail))==="approved":false;
 return <main className={`v2-site ${styles.page}`} id="pod-access">
  <div className={styles.shell} style={{maxWidth:480}}>
   <header className={styles.header}>
    <Link href="/" className={styles.brand} aria-label="PodScape Labs, home">
     <span className={styles.brandMark}><PodscapeLineIcon name="leaf"/></span>
     <span className={styles.brandText}><strong>PodScape</strong><small>LABS / EARLY ACCESS</small></span>
    </Link>
    <div className={styles.headerActions}><ThemeToggle/></div>
   </header>

   <div className={styles.content} style={{gridTemplateColumns:"minmax(0,1fr)"}}>
    <section aria-labelledby="pod-access-title" style={{textAlign:"center",padding:"16px 8px"}}>
     <p style={{color:"var(--accent)",fontSize:12,fontWeight:700}}>EARLY ACCESS</p>
     <h1 id="pod-access-title" style={{fontFamily:"var(--display)",fontSize:"clamp(30px,6vw,44px)",margin:"8px 0"}}>Welcome to PodScape.</h1>
     <p style={{color:"var(--text-secondary)",margin:0}}>Your hobby. Your space.</p>
    </section>

    {guestIndexEnabled()&&!approved?<section className={styles.header} style={{display:"grid",gap:12}}>
      <Link className={styles.brand} href="/ledger">Explore the Index <PodscapeLineIcon name="arrow-right"/></Link>
      <details><summary>Sign in or create an account</summary><MaintenanceMemberAccess approved={approved}/></details>
    </section>:<MaintenanceMemberAccess approved={approved}/>}
   </div>

   

   <footer className={styles.footer}>
    <span>PodScape Labs · Made in Canada</span>
    <span><a href="https://podbound.net" target="_blank" rel="noopener noreferrer">Visit PodBound</a></span>
   </footer>
  </div>
 </main>;
}
