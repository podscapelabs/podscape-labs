import Link from "next/link";
import { redirect } from "next/navigation";
import {getOwnerAnalyticsStats} from "@/lib/owner-analytics";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { customerSupabase } from "@/lib/customer-auth/server";
import { signOutAdmin } from "@/app/admin/actions";
import styles from "./page.module.css";
import { ownerOperations,ownerDesks } from "@/data/owner-desks";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import { OwnerDeskDirectory } from "@/components/OwnerDeskDirectory";
import { TestAchievementButton } from "@/components/TestAchievementButton";
import { OwnerThemeRestoreButton } from "@/components/OwnerThemeRestoreButton";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";


export const dynamic = "force-dynamic";
export const metadata = { title: "Owner Studio | PodScape Labs", robots: { index: false, follow: false } };

export default async function OwnerToolsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const [db,stats]=await Promise.all([customerSupabase(),getOwnerAnalyticsStats()]);
  const { data: { user } } = db ? await db.auth.getUser() : { data: { user: null } };

  return <main className={styles.page}>
    <div className={styles.inner}>
      <OwnerDeskDirectory scope={user?.id||"owner"} summary={{registrations:stats.registrationsByDay,isopods:stats.keeper?.isopods??null,springtails:stats.keeper?.springtails??null,bins:stats.activeBins,keepers:stats.keeper?.keepers??null,accounts:stats.accounts,new7d:stats.last7d,logs:stats.careRecords,recentLogs:stats.careLast30d,collection:stats.collectionEntries,wishlist:stats.wishlistEntries}} actions={<Link href="/app">Home →</Link>} shortcuts={<PortalShortcutDock portal="owner-studio" label="Owner Studio shortcuts"
          defaults={["/account/owner-tools/analytics","/admin/feedback","/admin/puzzle-desk","/admin/early-access","/admin/species","/admin/products"]}
          features={[...ownerOperations,...ownerDesks].map(item=>({id:item.href,label:item.title,icon:item.icon,href:item.href}))}/>}/>

      <section className={styles.other} aria-labelledby="more-heading">
        <div className={styles.sectionHeading}><div><h2 id="more-heading">Owner QA tools</h2></div></div>
        <div className={styles.links}>
          <details className={styles.qa}><summary><PodscapeLineIcon name="creative" /> Theme tester <span>Owner QA</span></summary><div><p>Show the floating five-theme switcher for page-by-page visual checks. You can dismiss it again at any time.</p><OwnerThemeRestoreButton /></div></details>
          <details className={styles.qa}><summary><PodscapeLineIcon name="achievement" /> Achievement banner preview <span>Owner QA</span></summary><div><p>Preview the achievement banner without changing EXP or unlocking an achievement.</p><TestAchievementButton /></div></details>
        </div>
      </section>
      <form action={signOutAdmin} className={styles.signOut}><button type="submit">Sign out of owner access</button></form>
    </div>
  </main>;
}
