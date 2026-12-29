import {getSpeciesPhotoGallery} from "@/lib/member-photo-gallery";
import type {Metadata} from "next";
import Link from "next/link";
import {PlatformShell} from "@/components/PlatformShell";
import {ColoniesPortal} from "@/components/ColoniesPortal";
import {getMemberCollectionState} from "@/lib/member-collection";
import {listEnclosures,listManagerActivity} from "@/lib/keeper";
import {getSpeciesRecords} from "@/lib/species-store";
import {isSpeciesRecordActive} from "@/data/species";
import {resolveCollectionView} from "@/lib/collection-views";
import styles from "../page.module.css";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"My Colonies | PodScape Labs",robots:{index:false,follow:false}};
export default async function MyColoniesPage({searchParams}:{searchParams:Promise<{intent?:string;species?:string;view?:string;q?:string;workflow?:string}>}){
 const member=await getMemberCollectionState();
 const options=await searchParams;
 if(!member.signedIn)return <PlatformShell><main className={styles.page}><section className={styles.empty}><h2>Your collection is private.</h2><Link href="/account/login">Member sign in →</Link></section></main></PlatformShell>;
 const [recordsResult,binsResult,activityResult]=await Promise.allSettled([getSpeciesRecords(),listEnclosures(),listManagerActivity(30)]);
 if(binsResult.status==="rejected")return <PlatformShell><main className={styles.page}><section className={styles.empty} role="alert">Your colonies are temporarily unavailable.</section></main></PlatformShell>;
 const bins=binsResult.value;
 const baseRecords=(recordsResult.status==="fulfilled"?recordsResult.value:[]).filter(record=>record.kind==="species"&&(isSpeciesRecordActive(record)||bins.some(bin=>bin.speciesId===record.id)));
 const linkedIds=new Set([...bins.map(bin=>bin.speciesId),...(options.view==="saved"?member.ids:[])]);
 const records=await Promise.all(baseRecords.map(async record=>{
  if(record.image||!linkedIds.has(record.id)||record.status!=="published")return record;
  try{const photo=(await getSpeciesPhotoGallery(record.id)).find(item=>item.status==="approved");return photo?{...record,image:photo.url}:record}catch{return record}
 }));
 return <PlatformShell><main className={styles.page}><div className={styles.dashboard}>{recordsResult.status==="rejected"?<p role="status">Species details are temporarily unavailable.</p>:null}<ColoniesPortal key={JSON.stringify([options.view,options.species,options.q,options.intent,options.workflow])} scope={member.userId||"guest"} bins={bins} events={activityResult.status==="fulfilled"?activityResult.value:[]} activityAvailable={activityResult.status==="fulfilled"} initialWorkflow={options.workflow==="care"||options.workflow==="bulk"||options.workflow==="schedule"||options.workflow==="history"||options.workflow==="notes"||options.workflow==="population"||options.workflow==="add"?options.workflow:undefined} records={records} collectedIds={member.ids} initialView={options.view||options.species||options.q||options.intent?resolveCollectionView(options.view,options.species,bins):undefined} initialQuery={options.q?.trim().slice(0,200)} initialSpecies={options.species} intent={options.intent==="notes"?"notes":undefined}/></div></main></PlatformShell>;
}
