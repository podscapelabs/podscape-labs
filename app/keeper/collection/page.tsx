import {getSpeciesPhotoGallery} from "@/lib/member-photo-gallery";
import {redirect} from "next/navigation";
import {addBinHref,resolveColonyDirectoryTask,resolveCareSelection} from "@/lib/colony-workspace-navigation";
import type {Metadata} from "next";
import Link from "next/link";
import {PlatformShell} from "@/components/PlatformShell";
import {ColoniesPortal} from "@/components/ColoniesPortal";
import {getMemberCollectionState} from "@/lib/member-collection";
import {listEnclosures,listManagerActivity,listCareSessionDates} from "@/lib/keeper";
import {getSpeciesRecords} from "@/lib/species-store";
import {isSpeciesRecordActive} from "@/data/species";
import {resolveCollectionView} from "@/lib/collection-views";
import styles from "../page.module.css";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"My Colonies | PodScape Labs",robots:{index:false,follow:false}};
export default async function MyColoniesPage({searchParams}:{searchParams:Promise<{intent?:string;species?:string;view?:string;q?:string;workflow?:string;selectedBin?:string}>}){
 const options=await searchParams;
 if(options.workflow==="add")redirect(addBinHref(options.species));
 const directoryTask=resolveColonyDirectoryTask(options.workflow);
 const member=await getMemberCollectionState();
 if(!member.signedIn)return <PlatformShell><main className={styles.page}><section className={styles.empty}><h2>Your collection is private.</h2><Link href="/account/login">Member sign in →</Link></section></main></PlatformShell>;
 const [recordsResult,binsResult,activityResult,careResult]=await Promise.allSettled([getSpeciesRecords(),listEnclosures(),listManagerActivity(30),(directoryTask==="care"||(!directoryTask&&(options.view==="active"||!!options.species||!!options.q||!!options.intent))&&options.view!=="saved"&&options.view!=="archived")?listCareSessionDates():Promise.resolve(null)]);
 if(binsResult.status==="rejected")return <PlatformShell><main className={styles.page}><section className={styles.empty} role="alert">Your colonies are temporarily unavailable.</section></main></PlatformShell>;
 const bins=binsResult.value;
 const initialSelectedBin=directoryTask==="care"?resolveCareSelection(options.selectedBin,bins):undefined;
 const baseRecords=(recordsResult.status==="fulfilled"?recordsResult.value:[]).filter(record=>record.kind==="species"&&(isSpeciesRecordActive(record)||bins.some(bin=>bin.speciesId===record.id)));
 const linkedIds=new Set([...bins.map(bin=>bin.speciesId),...(options.view==="saved"?member.ids:[])]);
 const records=await Promise.all(baseRecords.map(async record=>{
  if(record.image||!linkedIds.has(record.id)||record.status!=="published")return record;
  try{const photo=(await getSpeciesPhotoGallery(record.id)).find(item=>item.status==="approved");return photo?{...record,image:photo.url}:record}catch{return record}
 }));
 return <PlatformShell><main className={styles.page}><div className={styles.dashboard}>{recordsResult.status==="rejected"?<p role="status">Species details are temporarily unavailable.</p>:null}<ColoniesPortal key={JSON.stringify([options.view,options.species,options.q,options.intent,options.workflow,initialSelectedBin])} scope={member.userId||"guest"} bins={bins} events={activityResult.status==="fulfilled"?activityResult.value:[]} activityAvailable={activityResult.status==="fulfilled"} careDates={careResult.status==="fulfilled"?careResult.value:null} initialDirectoryTask={directoryTask} initialSelectedBin={initialSelectedBin} initialWorkflow={options.workflow==="schedule"||options.workflow==="history"||options.workflow==="notes"?options.workflow:undefined} records={records} collectedIds={member.ids} initialView={directoryTask?"active":options.view||options.species||options.q||options.intent?resolveCollectionView(options.view,options.species,bins):undefined} initialQuery={options.q?.trim().slice(0,200)} initialSpecies={options.species} intent={options.intent==="notes"?"notes":undefined}/></div></main></PlatformShell>;
}
