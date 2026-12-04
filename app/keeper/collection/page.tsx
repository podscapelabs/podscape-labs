import type { Metadata } from "next";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import Link from "next/link";
import { PlatformShell } from "@/components/PlatformShell";
import { KeeperMobileNav } from "@/components/KeeperMobileNav";
import {PortalState} from "@/components/PortalState";
import { ColoniesPortal } from "@/components/ColoniesPortal";
import { ManagerColonies } from "@/components/ManagerColonies";
import { getMemberCollectionState } from "@/lib/member-collection";
import { listEnclosures } from "@/lib/keeper";
import { getSpeciesRecords } from "@/lib/species-store";
import { isSpeciesRecordActive } from "@/data/species";
import styles from "./page.module.css";
import {resolveCollectionView} from "@/lib/collection-views";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Colonies | PodScape Labs", robots: { index: false, follow: false } };

export default async function MyColoniesPage({searchParams}:{searchParams:Promise<{intent?:string;species?:string;view?:string;q?:string}>}) {
  const member = await getMemberCollectionState();
  const options=await searchParams;
  const intent=options.intent==="notes"?"notes":undefined;
  let unavailable = false;
  let bins: Awaited<ReturnType<typeof listEnclosures>> = [];
  let records: Awaited<ReturnType<typeof getSpeciesRecords>> = [];
  if (member.signedIn) {
    try { [records, bins] = await Promise.all([getSpeciesRecords(), listEnclosures()]); }
    catch { unavailable = true; }
  }
  const view=resolveCollectionView(options.view,options.species,bins);
  const archivedView=view==="archived",savedView=view==="saved";
  const active = bins.filter(bin => archivedView?bin.isArchived:!bin.isArchived);
  const species = records.filter(record => record.kind === "species" && (isSpeciesRecordActive(record)||bins.some(bin=>bin.speciesId===record.id)));
  const query=typeof options.q==="string"?options.q.trim().slice(0,200):"";
  const browsing=Boolean(options.view||options.species||intent||query);
  if(member.signedIn&&!unavailable&&!browsing)return <PlatformShell><main className={styles.page}><div className={styles.inner}><ColoniesPortal scope={member.userId||"guest"} bins={bins} records={species} collectedIds={member.ids}/></div></main><KeeperMobileNav active="keeper"/></PlatformShell>;
  return <PlatformShell>
    <div className={styles.page}>
      <div className={styles.inner}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/keeper">← Manager Dashboard</Link></nav>
        <header className={styles.heading}>
          
          <h1>{savedView?"Saved species":archivedView?"Archived bins":"My Colonies"}</h1>
          <p>{savedView?"Species saved for later, separate from your active enclosures.":archivedView?"Your preserved bins and care records.":"Find a bin, record care, or manage your collection."}</p>
          <nav className={styles.views} aria-label="Collection views"><Link href="/keeper/collection">My Colonies portal</Link><Link href="/keeper/collection?view=active" aria-current={view==="active"?"page":undefined}>Active bins</Link><Link href="/keeper/collection?view=saved" aria-current={savedView?"page":undefined}>Saved species</Link><Link href="/keeper/collection?view=archived" aria-current={archivedView?"page":undefined}>Archived</Link></nav>
        </header>
        {!member.signedIn ? <PortalState kind="empty" title="Your colonies are private." description="Sign in to see and manage your records." icon="lock" action={<Link data-ps-action="primary" href="/account/login">Sign in →</Link>}/>
          : unavailable ? <PortalState kind="error" title="Colony records are unavailable." description="Try again when the Keeper database is available." action={<Link data-ps-action="secondary" href="/keeper/collection">Try again</Link>}/>
          : <ManagerColonies key={(member.userId||"guest")+":"+view+":"+(options.species||"")+":"+query} scope={member.userId||"guest"} explicitView={Boolean(options.view||options.species||intent||query)} initialQuery={query} records={species} bins={active} allBins={bins.map(({speciesId,isArchived})=>({speciesId,isArchived}))} collectedIds={member.ids} intent={intent} initialSpecies={options.species} archivedView={archivedView} savedView={savedView} />}
      </div>
    </div>
    {member.signedIn ? <KeeperMobileNav active="keeper"/> : null}
  </PlatformShell>;
}
