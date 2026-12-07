import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {SubstrateCalculatorWidget} from "@/components/InteractiveWidgets";
import { SpeciesCompactWidget } from "@/components/SpeciesCompactWidget";
import { SpeciesDashboardWorkspace } from "@/components/SpeciesDashboardWorkspace";
import {managerCollectionHref} from "@/lib/manager-views";
import {binDisplayName} from "@/lib/bin-identity";
import {QuickAddBin} from "@/components/QuickAddBin";
import {SpeciesCollectionHub} from "@/components/SpeciesCollectionHub";
import {MemberPhotoGallery} from "@/components/MemberPhotoGallery";
import {getSpeciesPhotoGallery} from "@/lib/member-photo-gallery";
import {listEnclosures} from "@/lib/keeper";
import { SpeciesProfileNavigator } from "@/components/SpeciesProfileNavigator";
import {MoistureAndHumidityWidget,BreedingDevelopmentWidget,TaxonomyOriginWidget,FeedingEcologyWidget,HabitatSetupWidget,BehaviourEcologyWidget,ResearchSourcesWidget} from "@/components/SpeciesResearchWidgets";
import {getSpeciesTraitId} from "@/lib/species-traits";
import { PinToHome } from "@/components/PinToHome";
import { customerSupabase } from "@/lib/customer-auth/server";
import { PlatformShell } from "@/components/PlatformShell";
import {RotatingSpeciesPhoto} from "@/components/RotatingSpeciesPhoto";
import {SpeciesProfileSearch} from "@/components/SpeciesProfileSearch";
import { SpeciesDiscoveryTracker } from "@/components/SpeciesDiscoveryTracker";
import styles from "@/components/SpeciesProfile.module.css";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";
import homeStyles from "@/components/PodscapeHome.module.css";
import { isSpeciesRecordActive, speciesDisplayName, speciesGenus, speciesRecordLabel, speciesScientificName } from "@/data/species";
import { isGuideActive } from "@/data/guides";
import { getGuideRecords } from "@/lib/guide-store";
import { getMemberCollectionState } from "@/lib/member-collection";
import { getSpeciesRecord, getSpeciesRecords } from "@/lib/species-store";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const record = await getSpeciesRecord((await params).slug);
  return { title: record ? `${speciesDisplayName(record)} — ${speciesScientificName(record)} | Podscape Index` : "Species record", robots: { index: false, follow: false } };
}

/** A short introductory extract, not a second full husbandry article. */
function introText(value: string, fallback = "") {
  const plain = value.replace(/#{1,6}\s+/g, "").replace(/\s+/g, " ").trim();
  if (!plain) return "";
  if (plain.length <= 235) return plain;
  const firstTwo = plain.match(/^(.+?[.!?])(?:\s+(.+?[.!?]))?(?:\s|$)/);
  const sentenceText = firstTwo ? [firstTwo[1], firstTwo[2]].filter(Boolean).join(" ") : "";
  if (sentenceText.length >= 60 && sentenceText.length <= 260) return sentenceText;
  const cutoff = plain.lastIndexOf(" ", 232);
  return plain.slice(0, cutoff > 120 ? cutoff : 232).trimEnd() + "…";
}

/** Keep Basic Care scannable even when older imports append editorial commentary.
 * The underlying temperature field remains unchanged.
 */
function displayTemperature(value:string){
 const source=value.trim();
 const match=source.match(/^(\d+(?:\.\d+)?)\s*[–—-]\s*(\d+(?:\.\d+)?)\s*°\s*C/i);
 if(!match)return source;
 const low=Number(match[1]),high=Number(match[2]);
 if(!Number.isFinite(low)||!Number.isFinite(high)||low>high)return source;
 const toF=(c:number)=>Math.round(c*9/5+32);
 return match[1]+"–"+match[2]+"°C ("+toF(low)+"–"+toF(high)+"°F)";
}

export default async function SpeciesPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ ownerPreview?: string }> }) {
  const awaitedSlug = (await params).slug;
  // Load the catalogue once: the active profile and adjacent navigation use the same snapshot.
  const allRecords = await getSpeciesRecords();
  const record = allRecords.find(item => item.slug === awaitedSlug);
  if (!record) notFound();
  const previewRequested = (await searchParams).ownerPreview === "1";
  const unpublished = record.status !== "published" || record.kind !== "species";
  // A draft may not be opened publicly, even when its direct slug is known.
  if ((unpublished || previewRequested) && !(previewRequested && await isAdminAuthenticated())) notFound();

  const [member, db] = await Promise.all([getMemberCollectionState(), customerSupabase()]);
  const { data: { user } } = db ? await db.auth.getUser() : { data: { user: null } };
  const catalogue = allRecords
    .filter(item => isSpeciesRecordActive(item) && item.kind === "species")
    .sort((a,b)=>a.catalogueNumber.localeCompare(b.catalogueNumber,"en",{numeric:true,sensitivity:"base"}))
    .map(item=>({slug:item.slug,name:speciesDisplayName(item)}));
  const collectionEntry = member.entries.find(entry => entry.speciesId === record.id);
  let speciesBins:Awaited<ReturnType<typeof listEnclosures>>=[];
  let binsUnavailable=false;
  if(member.signedIn){try{speciesBins=await listEnclosures(record.id);}catch{binsUnavailable=true;}}
  const communityPhotos=record.kind==="species"&&record.status==="published"?await getSpeciesPhotoGallery(record.id):[];
  const approvedPhotoRotation=communityPhotos.filter(photo=>photo.status==="approved").slice(0,3).map(photo=>({url:photo.url,credit:photo.credit}));
  const displayName = speciesDisplayName(record);
  const scientificName = speciesScientificName(record);

  // Only render explicitly authored species facts. Empty fields never become assumptions.
  const quickFacts = [
    {label:"Care difficulty",value:record.careLevel},
    {label:"Temperature",value:displayTemperature(record.temperature),note:record.temperatureNote},
    {label:"Activity",value:record.activity,note:record.activityNote},
    {label:"Reproduction",value:record.reproduction,note:record.reproductionNote},
  ].filter(entry=>typeof entry.value==="string"&&entry.value.trim().length>0&&entry.value!=="Not established");
  // Legacy preview copy must never masquerade as a published species description.
  const isPlaceholder = (value: string) => /temporary (?:visual )?record for testing|placeholder (?:text|description)|lorem ipsum/i.test(value);
  const summary = isPlaceholder(record.summary || "") ? "" : record.summary || "";
  const authoredAbout = isPlaceholder(record.about || "") ? "" : record.about || "";
  const about = introText(authoredAbout || summary);
  // Specialist cards do not appear in the library until their data exists for this species.
  const hasResearch=(keys:(keyof typeof record)[])=>keys.some(key=>typeof record[key]==="string"&&Boolean((record[key] as string).trim()));
  const moistureAvailable=(typeof record.moistureRangeStart==="number"&&typeof record.moistureRangeEnd==="number")
    ||Boolean(record.moistureProfile?.trim())
    ||hasResearch(["humidityMin","humidityMax","moistZoneCoverage","moistRefugeCondition","moistureGradientGuidance"]);
  const breedingAvailable=hasResearch(["incubationPeriod","maturityAge","breedingSeason"])||(record.organismGroup!=="springtail"&&(hasResearch(["broodAverage"])||(Boolean(record.broodMin?.trim())&&Boolean(record.broodMax?.trim()))));
  const taxonomyAvailable=hasResearch(["taxonomicStatus","taxonomicSynonyms","nativeDistribution","morphOrigin","identificationNotes"]);
  const nutritionAvailable=Boolean(record.feeding?.trim())||hasResearch(["stapleDiet","proteinGuidance","calciumGuidance","dietaryCautions"]);
  const behaviourAvailable=hasResearch(["adultSizeMm","lifespan","defensiveBehaviour","visibilityNotes"]);
  const habitatAdvancedAvailable=Boolean(record.ventilation?.trim()||record.substrate?.trim())||hasResearch(["naturalMicrohabitat","substrateDepth","enclosureGuidance","bioactiveSuitability"]);
  const sourcesAvailable=hasResearch(["researchSources","evidenceScope","evidenceQuality","evidenceNotes","lastReviewed"]);

  const notableTraits = [...new Set((record.notableTraits || []).map(trait => trait.trim()).filter(Boolean))].slice(0, 5);
  let relatedGuides: { slug: string; title: string; summary: string }[] = [];
  try {
    const guides = await getGuideRecords();
    relatedGuides = guides.filter(guide => isGuideActive(guide) && guide.status === "published"
      && guide.relatedSpeciesSlugs.includes(record.slug))
      .map(guide => ({ slug: guide.slug, title: guide.title, summary: guide.summary }));
  } catch {
    // A temporary guide-store outage should never prevent a species profile loading.
  }

  return <PlatformShell>
    <main className={styles.page}>
      <div className="v2-container">
        {!previewRequested && member.signedIn && record.kind === "species" ? <SpeciesDiscoveryTracker speciesId={record.id} /> : null}
        {previewRequested ? <div className={styles.ownerPreviewBanner}><span>Private owner preview · {record.status}</span><Link href={`/admin/species?record=${encodeURIComponent(record.id)}`}>← Return to Ledger Desk</Link></div> : null}
        <div className={styles.profileTopline}>
          <Link href="/ledger" className={styles.ledgerBack}>← Index</Link>
          <span className={styles.catalogueLabel}>{record.catalogueNumber}</span>
        </div>

        <SpeciesProfileNavigator currentSlug={record.slug} catalogue={previewRequested ? [] : catalogue}>
        <header className={`${homeStyles.hero} ${styles.speciesHomeHero} ${record.image||approvedPhotoRotation.length ? styles.speciesHeroHasArt : styles.speciesHeroNoArt}`}>
          {record.image||approvedPhotoRotation.length ? <div className={styles.speciesHeroArt}><RotatingSpeciesPhoto className={homeStyles.heroImage} mode="hero" official={record.image} officialAlt={record.imageAlt||scientificName} approved={approvedPhotoRotation} positionX={record.imagePositionX} positionY={record.imagePositionY} zoom={record.imageZoom}/></div> : null}
          <div className={homeStyles.heroContent}>
            <p className={homeStyles.eyebrow}>INDEX · SPECIES PROFILE</p>
            <h1>{displayName}</h1>
            <p className={styles.speciesHeroScientific}><em>{scientificName}</em></p>
            <p className={styles.speciesHeroIdentity}>{speciesGenus(record)} <span aria-hidden="true">·</span> {speciesRecordLabel(record)}</p>
          </div>
        </header>
        </SpeciesProfileNavigator>
        {!previewRequested&&record.kind==="species"&&record.status==="published"&&member.signedIn?<section className={styles.profileBinAccess} aria-label="Your bins for this species">
          <header><h2>Your bins <span>{binsUnavailable?"":speciesBins.filter(bin=>!bin.isArchived).length}</span></h2><Link href={managerCollectionHref({species:record.id})}>My Colonies →</Link></header>
          {binsUnavailable?<p>Your bin records are temporarily unavailable.</p>:<>
          {speciesBins.some(bin=>!bin.isArchived)&&<p>{speciesBins.reduce((total,bin)=>total+(bin.isArchived?0:bin.quantity),0).toLocaleString()} recorded across your active bins</p>}
          {speciesBins.filter(bin=>!bin.isArchived).slice(0,4).map(bin=><Link className={styles.profileBinRow} href={"/keeper/"+bin.id} key={bin.id}><span>{binDisplayName(bin,displayName)}<small>{bin.quantity.toLocaleString()} recorded</small></span><PodscapeLineIcon name="arrow-right"/></Link>)}
          {speciesBins.filter(bin=>!bin.isArchived).length>4?<details><summary>Show all {speciesBins.filter(bin=>!bin.isArchived).length} bins</summary>{speciesBins.filter(bin=>!bin.isArchived).slice(4).map(bin=><Link className={styles.profileBinRow} href={"/keeper/"+bin.id} key={bin.id}><span>{binDisplayName(bin,displayName)}<small>{bin.quantity.toLocaleString()} recorded</small></span><PodscapeLineIcon name="arrow-right"/></Link>)}</details>:null}
          {!speciesBins.some(bin=>!bin.isArchived)?<p>No active bins for this species yet.</p>:null}
          <div className={styles.profileBinActions}><QuickAddBin speciesId={record.id} speciesName={displayName} existingNames={speciesBins.map(bin=>bin.name)}/>{speciesBins.some(bin=>bin.isArchived)?<Link href={managerCollectionHref({view:"archived",species:record.id})}>Archived bins →</Link>:null}</div>
          </>}
        </section>:null}
        {!previewRequested&&record.kind==="species"&&record.status==="published"?<div className={styles.dashboardPersonalActions}><PinToHome pin={{kind:"species",id:record.slug}} userId={user?.id||null}/></div>:null}
        <div className={styles.dashboardBody}>
           <SpeciesDashboardWorkspace scope={user?.id || "guest"} preview={previewRequested} compactWidgets={{
            substrate:{small:<SubstrateCalculatorWidget size="small"/>,medium:<SubstrateCalculatorWidget size="medium"/>},
            care:Object.fromEntries((["small","medium"] as const).map(size=>[size,<SpeciesCompactWidget key={size} title="At a Glance" icon="jar" facts={quickFacts.slice(0,size==="small"?1:3).map(f=>({label:f.label,value:f.value||"—"}))}><dl className={styles.dashboardFacts}>{quickFacts.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></SpeciesCompactWidget>])),
            collection:Object.fromEntries((["small","medium"] as const).map(size=>[size,<SpeciesCompactWidget key={size} title="Your Collection" icon="bookmark" facts={[{label:"Collection status",value:member.signedIn?(collectionEntry?"Collected":"Not collected"):"Sign in"},...(size==="medium"?[{label:"Active bins",value:binsUnavailable?"—":speciesBins.filter(b=>!b.isArchived).length}]:[])]}><SpeciesCollectionHub speciesId={record.id} speciesName={displayName} collected={Boolean(collectionEntry)} signedIn={member.signedIn} bins={speciesBins.map(({id,name,label,quantity,isArchived})=>({id,name,label,quantity,isArchived}))} unavailable={binsUnavailable}/></SpeciesCompactWidget>])),
            traits:Object.fromEntries((["small","medium"] as const).map(size=>[size,<SpeciesCompactWidget key={size} title="Notable Traits" icon="leaf" facts={notableTraits.slice(0,size==="small"?1:3).map((trait,i)=>({label:"Trait "+(i+1),value:trait}))}><ul className={styles.compactTraits}>{notableTraits.map(trait=><li key={trait}>{trait}</li>)}</ul></SpeciesCompactWidget>])),
            guides:Object.fromEntries((["small","medium"] as const).map(size=>[size,<SpeciesCompactWidget key={size} title="Related Guides" icon="book" facts={[{label:"Available guides",value:relatedGuides.length},...(size==="medium"&&relatedGuides[0]?[{label:"Read next",value:relatedGuides[0].title}]:[])]}><div className={styles.relatedGuides}>{relatedGuides.map(guide=><Link href={"/field-guide/"+guide.slug} key={guide.slug}>{guide.title} →</Link>)}</div></SpeciesCompactWidget>])),
            moisture:Object.fromEntries((["small","medium"] as const).map(size=>[size,<SpeciesCompactWidget key={size} title="Moisture & Humidity" icon="droplet" facts={[...(record.humidityMin&&record.humidityMax?[{label:"Humidity",value:record.humidityMin+"–"+record.humidityMax+"%"}]:[]),...(record.moistureProfile?[{label:"Moisture profile",value:record.moistureProfile.replaceAll("-"," ")}]:[]),...(size==="medium"&&record.moistZoneCoverage?[{label:"Moist zone",value:record.moistZoneCoverage+"%"}]:[])].slice(0,size==="small"?1:3)}><MoistureAndHumidityWidget record={record}/></SpeciesCompactWidget>])),
            breeding:Object.fromEntries((["small","medium"] as const).map(size=>[size,<BreedingDevelopmentWidget key={size} record={record} size={size}/>])),
            taxonomy:Object.fromEntries((["small","medium"] as const).map(size=>[size,<TaxonomyOriginWidget key={size} record={record} size={size}/>])),
            nutrition:Object.fromEntries((["small","medium"] as const).map(size=>[size,<FeedingEcologyWidget key={size} record={record} size={size}/>])),
            behaviour:Object.fromEntries((["small","medium"] as const).map(size=>[size,<BehaviourEcologyWidget key={size} record={record} size={size}/>])),
            habitatAdvanced:Object.fromEntries((["small","medium"] as const).map(size=>[size,<HabitatSetupWidget key={size} record={record} size={size}/>]))
          }} widgets={{
            substrate:<SubstrateCalculatorWidget/>,
            collection:record.kind==="species"&&record.status==="published"?<SpeciesCollectionHub key={record.id+":"+Boolean(collectionEntry)} speciesId={record.id} speciesName={displayName} collected={Boolean(collectionEntry)} signedIn={member.signedIn} bins={speciesBins.map(({id,name,label,quantity,isArchived})=>({id,name,label,quantity,isArchived}))} unavailable={binsUnavailable}/>:null,
            photos:record.kind==="species"&&record.status==="published"?<MemberPhotoGallery species={[{id:record.id,name:displayName}]} signedIn={member.signedIn} initialPhotos={communityPhotos}/>:null,
            search:<SpeciesProfileSearch/>,
            about:about ? <details className={styles.dashboardAbout}>
              <summary><span className={styles.aboutSymbol} aria-hidden="true"><PodscapeLineIcon name="book" /></span><span className={styles.aboutSummary}><strong>About {displayName}</strong><span className={styles.aboutPreview}>{about}</span></span><span className={styles.aboutChevron} aria-hidden="true">⌄</span></summary>
              <div className={styles.aboutFull}><p>{authoredAbout || summary}</p></div>
            </details> : null,
            care:quickFacts.length ? <section className={styles.dashboardCare+" "+styles.glanceWidget} aria-label="At a Glance">
              <div className={styles.dashboardSectionHead}><h2>At a Glance</h2></div>
              <dl className={styles.dashboardFacts}>{quickFacts.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd>{label==="Care difficulty"?<small className={styles.glanceHelp}>{value==="Beginner"?"Suitable for newer keepers":value==="Intermediate"?"Some experience recommended":value==="Advanced"||value==="Expert"?"Experienced keepers recommended":null}</small>:null}</div>)}</dl>
            </section> : null,
            moisture: moistureAvailable ? <MoistureAndHumidityWidget record={record}/> : null,
            traits: notableTraits.length ? <section className={styles.speciesInfoCard}><h2>Notable traits</h2><ul className={styles.compactTraits}>{notableTraits.map(trait=><li key={trait} data-trait-id={getSpeciesTraitId(trait)||undefined}>{trait}</li>)}</ul></section> : null,
            guides: relatedGuides.length ? <section className={styles.speciesInfoCard}><h2>Related Field Guides</h2><div className={styles.relatedGuides}>{relatedGuides.map(guide=><Link href={`/field-guide/${guide.slug}`} key={guide.slug}><span><strong>{guide.title}</strong>{guide.summary?<small>{guide.summary}</small>:null}</span><b aria-hidden="true">→</b></Link>)}</div></section> : null,
            breeding: breedingAvailable ? <BreedingDevelopmentWidget record={record}/> : null,
            taxonomy: taxonomyAvailable ? <TaxonomyOriginWidget record={record}/> : null,
            nutrition: nutritionAvailable ? <FeedingEcologyWidget record={record}/> : null,
            behaviour: behaviourAvailable ? <BehaviourEcologyWidget record={record}/> : null,
            habitatAdvanced: habitatAdvancedAvailable ? <HabitatSetupWidget record={record}/> : null,
            sources: sourcesAvailable ? <ResearchSourcesWidget record={record}/> : null,
            personal: !previewRequested && record.kind === "species" ? <section className={styles.dashboardPersonal} aria-label="Your PodScape">
            <div className={styles.dashboardPersonalTitle}>Your PodScape</div>
            <div className={styles.dashboardPersonalActions}>
              {record.status === "published" ? <PinToHome pin={{ kind: "species", id: record.slug }} userId={user?.id || null} /> : null}
              
            </div>
          </section> : null,
            navigation: <nav className={styles.compactFooter} aria-label="Explore more">
            <Link href="/field-guide?topic=Species#all-guides">Explore species guides →</Link>
            <Link href="/ledger">← All species</Link>
          </nav>
          }} />

        </div>
      </div>
    </main>
  </PlatformShell>;
}
