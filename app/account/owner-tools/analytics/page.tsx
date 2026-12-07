import {AnalyticsWorkspace} from "./AnalyticsWorkspace";
import {customerSupabase} from "@/lib/customer-auth/server";
import {OwnerDeskHeader} from "@/components/OwnerDeskFoundation";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getOwnerAnalyticsStats } from "@/lib/owner-analytics";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";
import {OwnerAnalyticsShare} from "@/components/OwnerAnalyticsShare";
import { OnlineNow } from "@/components/OnlineNow";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner Analytics | PodScape Labs", robots: { index: false, follow: false } };

const format = (value:number|null) => value === null ? "—" : value.toLocaleString("en-CA");

export default async function OwnerAnalyticsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const [stats,db]=await Promise.all([getOwnerAnalyticsStats(),customerSupabase()]);
  const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
  const keeper=stats.keeper;
  const date=new Date(stats.snapshotAt).toLocaleDateString("en-CA",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"});
  const shareLines=[`PodScape community snapshot · ${date} (UTC)`,...(keeper?[`🪲 ${format(keeper.isopods)} recorded isopods`,`🌱 ${format(keeper.springtails)} recorded springtails`,`${format(keeper.population)} total recorded organisms`,`${format(keeper.activeBins)} active bins across ${format(keeper.keepers)} keeper accounts`,`${format(keeper.speciesRepresented)} species/morph records represented`,...(keeper.unclassified?[`${format(keeper.unclassified)} organisms awaiting classification`]:[])]:[]),...(stats.careRecords!==null?[`${format(stats.careRecords)} keeper log entries`]:[]),"Keeper-entered counts across active bins; includes owner/test records. Not a live census."];
  const peak = Math.max(1,...stats.registrationsByDay.map(item=>item.count));
  const metrics = [
    {label:"Registered",value:stats.accounts,icon:"community" as const,description:"All created accounts"},
    {label:"Confirmed",value:stats.confirmed,icon:"check" as const,description:"Verified email"},
    {label:"New this week",value:stats.last7d,icon:"calendar" as const,description:"Last 7 rolling days"},
    {label:"New · 30 days",value:stats.last30d,icon:"calendar" as const,description:"Last 30 rolling days"},
  ];
  return <main className={styles.page}><div className={styles.wrap}>
    <OwnerDeskHeader area="Analytics" title="Platform pulse" description="A clear view of the community and the activity behind PodScape." icon="community"/>

    <AnalyticsWorkspace scope={user?.id||"owner"} metricData={[{id:"registered",title:"Registered accounts",icon:"community",group:"Accounts",value:stats.accounts,note:"All created accounts"},{id:"confirmed",title:"Confirmed accounts",icon:"check",group:"Accounts",value:stats.confirmed,note:"Verified email"},{id:"daily",title:"Registrations · 24h",icon:"calendar",group:"Growth",value:stats.last24h,note:"Rolling 24 hours"},{id:"weekly",title:"Registrations · 7d",icon:"calendar",group:"Growth",value:stats.last7d,note:"Rolling seven days"},{id:"monthly",title:"Registrations · 30d",icon:"calendar",group:"Growth",value:stats.last30d,note:"Rolling 30 days"},{id:"isopods",title:"Recorded isopods",icon:"leaf",group:"Keeper community",value:keeper?.isopods??null,note:"Keeper-entered estimates in active bins"},{id:"springtails",title:"Recorded springtails",icon:"leaf",group:"Keeper community",value:keeper?.springtails??null,note:"Keeper-entered estimates in active bins"},{id:"population",title:"Recorded organisms",icon:"jar",group:"Keeper community",value:keeper?.population??null,note:"All recorded organisms in active bins"},{id:"keepers",title:"Active keepers",icon:"community",group:"Keeper community",value:keeper?.keepers??null,note:"Accounts with active bins"},{id:"bins",title:"Active bins",icon:"bin",group:"Keeper community",value:stats.activeBins,note:"Non-archived bins"},{id:"species",title:"Species and morphs",icon:"book",group:"Keeper community",value:keeper?.speciesRepresented??null,note:"Distinct catalogue IDs in bins"},{id:"logs",title:"Keeper logs",icon:"note",group:"Operations",value:stats.careRecords,note:"Recorded keeper log entries"},{id:"recentLogs",title:"Keeper logs · 30d",icon:"calendar",group:"Operations",value:stats.careLast30d,note:"Last 30 days"},{id:"collections",title:"Collection entries",icon:"bookmark",group:"Keeper community",value:stats.collectionEntries,note:"Saved entries across accounts"},{id:"wishlists",title:"Wishlist entries",icon:"heart",group:"Keeper community",value:stats.wishlistEntries,note:"Saved entries across accounts"},{id:"average",title:"Average per bin",icon:"jar",group:"Keeper community",value:keeper?.averagePerBin==null?null:Math.round(keeper.averagePerBin),note:"Rounded recorded population per bin"},{id:"profiles",title:"Member profiles",icon:"community",group:"Accounts",value:stats.memberProfiles,note:"Member profile records"},{id:"testers",title:"Approved testers",icon:"check",group:"Operations",value:stats.approvedTesters,note:"Approved early access testers"},{id:"confirmation",title:"Email confirmation rate",icon:"check",group:"Accounts",value:stats.accounts&&stats.confirmed!==null?Math.round(100*stats.confirmed/stats.accounts):null,note:"Share of registered accounts with confirmed email"}]} online={<OnlineNow/>} accounts={<>     <section className={styles.section} aria-labelledby="overview-title">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>OVERVIEW</p><h2 id="overview-title">At a glance</h2></div><span className={styles.detail}>Live database snapshot</span></div>
      <div className={styles.statsGrid}>
        {metrics.map(item=><article className={styles.metric} key={item.label}>
          <div className={styles.metricTop}><span>{item.label}</span><PodscapeLineIcon name={item.icon}/></div>
          <strong>{format(item.value)}</strong>
          <small>{item.description}</small>
        </article>)}
      </div>
      {stats.accountError ? <p role="status" className={styles.notice}>Some account statistics are temporarily unavailable; “—” means unverified, not zero.</p> : null}
    </section>

 </>}
keeper={<>     <section className={styles.section} aria-labelledby="keeper-totals-title">
      <div className={styles.sectionHeading}><h2 id="keeper-totals-title">Keeper community</h2><span className={styles.detail}>Active bins</span></div>
      <div className={styles.populationHero}><div><span>Recorded isopods</span><strong>{format(keeper?.isopods??null)}</strong><small>Keeper-entered population estimates</small></div><PodscapeLineIcon name="leaf"/></div>
      <div className={styles.secondaryGrid}>
        {[{label:"Recorded springtails",value:keeper?.springtails??null,icon:"leaf" as const},{label:"All recorded organisms",value:keeper?.population??null,icon:"jar" as const},{label:"Keeper accounts with bins",value:keeper?.keepers??null,icon:"community" as const},{label:"Species/morphs in bins",value:keeper?.speciesRepresented??null,icon:"book" as const},{label:"Active bins",value:stats.activeBins,icon:"bin" as const},{label:"Keeper log entries",value:stats.careRecords,icon:"note" as const},{label:"Log entries · 30d",value:stats.careLast30d,icon:"calendar" as const},{label:"Collection entries",value:stats.collectionEntries,icon:"bookmark" as const},{label:"Wishlist entries",value:stats.wishlistEntries,icon:"heart" as const},{label:"Average recorded per bin",value:keeper?.averagePerBin===null||keeper?.averagePerBin===undefined?null:Math.round(keeper.averagePerBin),icon:"jar" as const}].map(item=><article className={styles.smallMetric} key={item.label}><PodscapeLineIcon name={item.icon}/><span><strong>{format(item.value)}</strong><small>{item.label}</small></span></article>)}
      </div>
      {keeper?.unclassified?<p className={styles.notice}>{format(keeper.unclassified)} recorded organisms could not be classified from the species catalogue.</p>:null}
      {keeper&&keeper.ownerBins!==null&&keeper.ownerPopulation!==null?<details className={styles.info}><summary>Owner vs. other accounts</summary><p>Owner-role accounts: {format(keeper.ownerBins)} active bins · {format(keeper.ownerPopulation)} recorded organisms. Other accounts: {format(keeper.activeBins-keeper.ownerBins)} bins · {format(keeper.population-keeper.ownerPopulation)} recorded organisms. Test accounts without an owner role may be included in either group.</p></details>:null}
      <p className={styles.notice}>Active (non-archived) bins only. Counts are keeper-entered, not independently verified. Species/morph totals count distinct catalogue IDs; collection and wishlist entries are saved records across all accounts. “—” indicates unavailable data.</p>
      {keeper?<OwnerAnalyticsShare summary={shareLines.filter(line=>!line.includes("— recorded")).join("\n")}/>:<p role="status" className={styles.notice}>Population summary is temporarily unavailable. No partial totals are presented.</p>}
    </section>

 </>}
growth={<>     <section className={styles.bottomGrid} aria-label="Activity and registration trend">
      <div className={styles.panel}>
        <div className={styles.panelHead}><div><p className={styles.eyebrow}>PRESENCE</p><h2>Online now</h2></div><span className={styles.panelSymbol}><PodscapeLineIcon name="community"/></span></div>
        <OnlineNow />
        <details className={styles.info}><summary>How is this counted?</summary><p>Approximate connected browser sessions, not unique members. Idle or hidden tabs may stop contributing, and multiple tabs may count more than once.</p></details>
      </div>
      <div className={styles.panel}>
        <div className={styles.panelHead}><div><p className={styles.eyebrow}>GROWTH</p><h2>Registrations</h2></div><div className={styles.panelTotal}><strong>{format(stats.last7d)}</strong><small>7 days</small></div></div>
        <div className={styles.chart} role="img" aria-label={stats.accountError ? "Recent registration trend unavailable" : stats.registrationsByDay.map(day=>day.day+": "+day.count+" registrations").join(", ")}>
          {stats.registrationsByDay.map(day=><div className={styles.chartColumn} key={day.day}>
            <div className={styles.barTrack}><span className={styles.bar} style={{height:stats.accountError?"0%":(day.count?Math.max(5,(day.count/peak)*100):0)+"%"}} /></div>
            <small>{new Date(day.day+"T12:00:00Z").toLocaleDateString("en-CA",{weekday:"short",timeZone:"UTC"})}</small>
          </div>)}
        </div>
        <details className={styles.info}><summary>About this chart</summary><p>Account creations grouped by UTC day. This is not a visitor or session count.</p></details>
      </div>
    </section>

 </>}
operations={<>     <section className={styles.section} aria-labelledby="activity-title">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>OPERATIONS</p><h2 id="activity-title">Community and access</h2></div></div>
      <div className={styles.secondaryGrid}>
        {[
          {label:"Member profiles",value:stats.memberProfiles,icon:"community" as const},
          {label:"Approved testers",value:stats.approvedTesters,icon:"check" as const},
          {label:"Registrations · 24h",value:stats.last24h,icon:"calendar" as const},
          {label:"Email confirmation rate",value:stats.accounts&&stats.confirmed!==null?Math.round(100*stats.confirmed/stats.accounts):null,icon:"check" as const},
        ].map(item=><article className={styles.smallMetric} key={item.label}><PodscapeLineIcon name={item.icon}/><span><strong>{format(item.value)}{item.label==="Email confirmation rate"&&item.value!==null?"%":""}</strong><small>{item.label}</small></span></article>)}
      </div>
      <p className={styles.privacy}><PodscapeLineIcon name="lock"/> Private owner summary. No member email addresses or individual browsing histories are shown. Bin totals include owner and test records. Share only the aggregate snapshot above.</p>
    </section>
 </>} />
  </div></main>;
}
