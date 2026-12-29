import type { Metadata } from "next";
import Link from "next/link";
import { PlatformShell } from "@/components/PlatformShell";
import { getMemberCollectionState } from "@/lib/member-collection";
import { listEnclosures, listQuickCareDates, listQuickCareActivity } from "@/lib/keeper";
import { getSpeciesRecords } from "@/lib/species-store";
import { KeeperScanner } from "@/components/KeeperScanner";
import {PortalShell} from "@/components/PortalShell";
import {ColonyWorkspaceClose} from "@/components/ColonyWorkspaceClose";
import styles from "@/components/ColoniesPortal.module.css";
import type {ReactNode} from "react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Scan Bin | PodScape Keeper", robots: { index: false, follow: false } };

function ScanWorkspace({children}:{children:ReactNode}){return <PlatformShell><main className="v2-container"><section className={styles.directory} data-colony-care-workspace aria-label="Scan QR"><PortalShell title="Scan QR" icon="qr" actions={<ColonyWorkspaceClose title="Scan QR" routeKey="/keeper/scan"/>} search={null} shortcuts={null}/>{children}</section></main></PlatformShell>}

export default async function ScanPage({searchParams}:{searchParams:Promise<{bin?:string;manual?:string;mode?:string}>}) {
 const member = await getMemberCollectionState();
 if (!member.signedIn) return <ScanWorkspace><p>Please <Link href="/account/login">sign in</Link> to manage your own bins.</p></ScanWorkspace>;
 let enclosures: Awaited<ReturnType<typeof listEnclosures>> = [];
 try { enclosures = (await listEnclosures()).filter(e=>!e.isArchived); } catch { return <ScanWorkspace><p role="alert">Keeper storage is not available. Please check the customer database setup.</p></ScanWorkspace>; }
 const species = await getSpeciesRecords();
 const bins = enclosures.map(e=>{const record=species.find(s=>s.id===e.speciesId);return{id:e.id,name:e.name,label:e.label,quantity:e.quantity,status:e.status,breeding:e.breeding,speciesId:e.speciesId,species:record?.commonName||"Unlinked species",image:record?.image||null};});
 let careDates:Record<string,Record<string,string>>={};
 try{careDates=await listQuickCareDates(bins.map(b=>b.id));}catch{/* Care logging remains usable if history fails. */}
 let activity:Awaited<ReturnType<typeof listQuickCareActivity>>={};
 try{activity=await listQuickCareActivity(bins.map(b=>b.id));}catch{/* Recent activity is optional; full history remains available. */}
 const options = await searchParams;
 const requested = options.bin || "";
 const startManual = options.manual === "1";
 const careMode = options.mode === "care" || startManual;
 return <ScanWorkspace><KeeperScanner bins={bins} initialBinId={requested} startManual={startManual} careMode={careMode} careDates={careDates} activity={activity}/></ScanWorkspace>;
}
