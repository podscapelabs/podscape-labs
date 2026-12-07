import {redirect} from "next/navigation";
import type { Metadata } from "next";
import {ColoniesPortal} from "@/components/ColoniesPortal";
import {resolveManagerView,managerCollectionHref} from "@/lib/manager-views";
import {resolveCollectionView} from "@/lib/collection-views";
import Image from "next/image";
import Link from "next/link";
import { PlatformShell } from "@/components/PlatformShell";
import { ManagerWorkspace } from "@/components/ManagerWorkspace";
import type { ManagerBin } from "@/components/ManagerCareWidgets";

import { CreateEnclosure } from "@/components/KeeperWorkspace";
import { KeeperMobileNav } from "@/components/KeeperMobileNav";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";
import { FirstActionEmptyState } from "@/components/FirstActionEmptyState";
import { ManagerCareLaunch } from "@/components/ManagerInlineCare";
import type {ManagerWorkflow} from "@/components/ManagerWorkflowPanel";
import { getMemberCollectionState } from "@/lib/member-collection";
import { listEnclosures, listManagerActivity } from "@/lib/keeper";
import { getSpeciesRecords } from "@/lib/species-store";
import { speciesDisplayName, speciesScientificName, isSpeciesRecordActive } from "@/data/species";
import {binCardIdentity} from "@/lib/bin-identity";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manager | PodScape Labs", robots: { index: false, follow: false } };

export default async function KeeperIndex({ searchParams }: { searchParams: Promise<{ species?: string;workflow?:string;view?:string;collection?:string;focus?:string;q?:string;intent?:string }> }) {
  const member = await getMemberCollectionState();
  const options=await searchParams;
  if(options.view==="colonies"||options.view==="species"||options.workflow==="colonies")redirect(managerCollectionHref({view:options.collection,species:options.focus,q:options.q,intent:options.intent}));
  if(options.view==="care"||options.view==="history"){const params=new URLSearchParams();params.set("workflow",options.workflow||options.view);if(options.species)params.set("species",options.species);redirect("/keeper?"+params.toString());}
  if(!options.species){const params=new URLSearchParams();if(options.workflow)params.set("workflow",options.workflow);redirect("/keeper/collection"+(params.size?"?"+params.toString():""));}
  const [speciesResult,enclosureResult,activityResult]=member.signedIn?await Promise.allSettled([getSpeciesRecords(),listEnclosures(),listManagerActivity(30)] as const):[{status:"fulfilled" as const,value:[]},{status:"fulfilled" as const,value:[]},{status:"fulfilled" as const,value:[]}];
  const species=speciesResult.status==="fulfilled"?speciesResult.value:[];
  const enclosures=enclosureResult.status==="fulfilled"?enclosureResult.value:[];
  const unavailable=enclosureResult.status==="rejected";
  const activity=activityResult.status==="fulfilled"?activityResult.value:[];
  const activityAvailable=activityResult.status==="fulfilled";
  const requestedWorkflow=(["care","notes","population","bulk","add","schedule","history","colonies"] as string[]).includes(options.workflow||"")?options.workflow as ManagerWorkflow:undefined;
  const workspaceView=resolveManagerView(options.view,options.workflow);
  const collectionView=resolveCollectionView(options.collection,options.focus,enclosures);
  const collectionRecords=species.filter(record=>record.kind==="species"&&(isSpeciesRecordActive(record)||enclosures.some(bin=>bin.speciesId===record.id)));
  const collectionQuery=typeof options.q==="string"?options.q.trim().slice(0,200):"";
  const selected = options.species;
  const selectedRecord = species.find((record) => record.id === selected && record.kind === "species");
  const speciesById = new Map(species.map((record) => [record.id, record]));
  const namesBySpecies=new Map<string,string[]>();for(const bin of enclosures){const names=namesBySpecies.get(bin.speciesId)||[];names.push(bin.name);namesBySpecies.set(bin.speciesId,names)}
  const speciesOptions=species.filter(record=>record.kind==="species"&&record.status==="published"&&isSpeciesRecordActive(record)).map(record=>({id:record.id,name:speciesDisplayName(record),scientific:speciesScientificName(record),existingNames:namesBySpecies.get(record.id)||[]})).sort((a,b)=>a.name.localeCompare(b.name));
  const active = enclosures.filter((enclosure) => !enclosure.isArchived);
  const uniqueSpecies = new Set(active.map(enclosure => enclosure.speciesId)).size;
  const totalPopulation = active.reduce((total, enclosure) => total + enclosure.quantity, 0);
  const recent = [...active].sort((a,b) => Date.parse(b.updatedAt)-Date.parse(a.updatedAt)).slice(0,5);
  const firstBinHref = recent[0] ? `/keeper/${recent[0].id}` : "/keeper/new";
  const managerBins:ManagerBin[]=active.map(enclosure=>({
    id:enclosure.id,name:enclosure.name,label:enclosure.label,
    species:speciesById.get(enclosure.speciesId)?.commonName||"Species",
    displayName:binCardIdentity(enclosure,speciesById.get(enclosure.speciesId)).title,
    scientificName:binCardIdentity(enclosure,speciesById.get(enclosure.speciesId)).scientific,
    binDetail:binCardIdentity(enclosure,speciesById.get(enclosure.speciesId)).binName,
    quantity:enclosure.quantity,status:enclosure.status,breeding:enclosure.breeding,
    createdAt:enclosure.createdAt,updatedAt:enclosure.updatedAt
  }));

  return <PlatformShell>
    <main className={styles.page}>
      <div className={styles.dashboard}>
        {!member.signedIn ? <section className={styles.empty}>
          <PodscapeLineIcon name="jar" /><h2>Your Manager is private.</h2>
          <p>Sign in to manage bins, care records, and colony details.</p>
          <Link href="/account/login">Member sign in →</Link>
        </section> : unavailable ? <section className={styles.empty} role="alert"><h2>Manager is temporarily unavailable.</h2><p>The Keeper database connection could not be reached.</p></section> : <>
          {speciesResult.status==="rejected"?<p role="status" className={styles.managerModuleFine}>Species details are temporarily unavailable. Existing bin records remain accessible.</p>:null}
          <ManagerWorkspace key={[workspaceView,collectionView,options.focus,collectionQuery,options.intent,requestedWorkflow].join(":")} workspaceView={workspaceView} collection={workspaceView==="species"||workspaceView==="colonies"?<ColoniesPortal speciesView={workspaceView==="species"} scope={member.userId||"guest"} bins={enclosures} records={collectionRecords} collectedIds={member.ids} initialView={collectionView} initialQuery={collectionQuery} initialSpecies={options.focus} intent={options.intent==="notes"?"notes":undefined} embedded/>:null} scope={member.userId || "guest"} primaryHref={firstBinHref} requestedWorkflow={requestedWorkflow==="colonies"?undefined:requestedWorkflow??(workspaceView==="care"?"care":workspaceView==="history"?"history":undefined)} speciesOptions={speciesOptions} bins={managerBins} events={activity} activityAvailable={activityAvailable} stats={<div className={styles.metrics} role="group" aria-label="Manager collection snapshot">
            <Link href={managerCollectionHref()}><PodscapeLineIcon name="leaf" /><strong>{uniqueSpecies}</strong><span>Species</span><b>›</b></Link>
            <Link href={managerCollectionHref()}><PodscapeLineIcon name="bin" /><strong>{active.length}</strong><span>Bins</span><b>›</b></Link>
            <Link href={managerCollectionHref()}><PodscapeLineIcon name="community" /><strong>{totalPopulation}</strong><span>Recorded population</span><b>›</b></Link>
          </div>} enclosures={<section className={styles.section}>
            <header><h2>Recent bins</h2><Link href={managerCollectionHref({view:"active"})}>View all <span>→</span></Link></header>
            {recent.length ? <div className={styles.attentionList}>{recent.map(enclosure => {
              const record = speciesById.get(enclosure.speciesId);
              return <div className={styles.directBinRow} key={enclosure.id}>
                <Link className={styles.directBinMain} href={`/keeper/${enclosure.id}`} aria-label={`Open ${binCardIdentity(enclosure,record).title}`}>
                  <span className={styles.thumb}>{record?.image ? <Image src={record.image} alt="" fill sizes="58px" style={{objectFit:"cover",objectPosition:`${record.imagePositionX}% ${record.imagePositionY}%`}}/>:<PodscapeLineIcon name="jar"/>}</span>
                  <span><strong>{binCardIdentity(enclosure,record).title}</strong><small>{binCardIdentity(enclosure,record).scientific}</small><small>{[binCardIdentity(enclosure,record).binName,enclosure.label,`${enclosure.quantity} recorded`,enclosure.status.replaceAll("-"," ")].filter(Boolean).join(" · ")}</small></span>
                  <b aria-hidden="true">›</b>
                </Link>
                <ManagerCareLaunch binId={enclosure.id} binName={binCardIdentity(enclosure,record).title}/>
              </div>;
            })}</div> : <FirstActionEmptyState icon="jar" eyebrow="YOUR FIRST COLONY" title="Your first colony starts here." description="Add an enclosure to begin recording its population, care and observations. Your new colony will appear here automatically." primary={{href:"/keeper/new",label:"Add Your First Colony"}} secondary={{href:"/ledger",label:"Explore species"}} compact/>}
          </section>} />
          {selectedRecord ? <CreateEnclosure speciesId={selectedRecord.id} speciesName={`${speciesDisplayName(selectedRecord)} · ${speciesScientificName(selectedRecord)}`} /> : null}
        </>}
      </div>
    </main>
    {member.signedIn ? <KeeperMobileNav active="keeper" /> : null}
  </PlatformShell>;
}
