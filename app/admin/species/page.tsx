import {SpeciesIdentificationResearch} from "@/components/SpeciesIdentificationResearch";
import {getApprovedSpeciesThumbnails} from "@/lib/member-photo-gallery";
import Link from "next/link";
import {markets} from "@/lib/market-insights";
import ResearchQueue from "./research-queue";
import {SpeciesDeskTabs} from "@/components/SpeciesDeskTabs";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {CombinedSpeciesResearch} from "@/components/CombinedSpeciesResearch";
import SpeciesMarketEvidence from "@/app/account/owner-tools/market-insights/species-evidence";
import MarketQuickImport from "@/app/account/owner-tools/market-insights/quick-import";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import {OwnerDeskHeader,OwnerDeskNotice} from "@/components/OwnerDeskFoundation";
import { redirect } from "next/navigation";
import { AdminPhotoEditor } from "@/components/AdminPhotoEditor";
import { LedgerUnsavedGuard } from "@/components/LedgerUnsavedGuard";
import { LedgerDeskWorkflow } from "@/components/LedgerDeskWorkflow";
import { LedgerQuickImport } from "@/components/LedgerQuickImport";
import { SpeciesResearchEditor } from "@/components/SpeciesResearchEditor";
import { NotableTraitPicker } from "@/components/NotableTraitPicker";

import { speciesDisplayName, speciesRecordLabel, speciesScientificName } from "@/data/species";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {officialPhotoLibrary} from "@/lib/official-media";
import {getProductRecords} from "@/lib/product-store";
import { getSpeciesRecords } from "@/lib/species-store";
import { speciesReadiness,speciesResearchCoverage ,speciesCoreCare} from "@/lib/species-readiness";
import { createSpeciesRecord, saveSpeciesRecord, toggleSpeciesArchive } from "./actions";
import styles from "./ledger-desk.module.css";

export const dynamic = "force-dynamic";

type SpeciesDeskProps = {
  searchParams: Promise<{ record?: string; region?:string; sort?:string; tab?:string; queue?:string; q?:string; review?:string; view?: string; research?: string; saved?: string; created?: string; error?: string }>;
};

export default async function SpeciesDeskPage({ searchParams }: SpeciesDeskProps) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const params = await searchParams;
  const db=getSupabaseAdmin();
  const [records,vendorResult]=await Promise.all([getSpeciesRecords(),db?db.from("market_sources").select("name,country,feed_url"):null]);
  const vendors=vendorResult?.data||[];
  const galleryThumbs=await getApprovedSpeciesThumbnails(records.filter(r=>!r.image&&r.status==="published").map(r=>r.id));
  const officialPhotos=officialPhotoLibrary(records,await getProductRecords());
  const archivedView = params.view === "archived";
  // Catalogue order is consistent in both desktop navigation and mobile picker.
  // Numeric comparison keeps PL-SP-9 before PL-SP-10, even without zero-padding.
  const compareCatalogue = (a: (typeof records)[number], b: (typeof records)[number]) => {
    const aNumber = a.catalogueNumber.trim();
    const bNumber = b.catalogueNumber.trim();
    if (!aNumber && bNumber) return 1;
    if (aNumber && !bNumber) return -1;
    const order = aNumber.localeCompare(bNumber, "en", { numeric: true, sensitivity: "base" });
    return order || speciesDisplayName(a).localeCompare(speciesDisplayName(b), "en", { numeric: true, sensitivity: "base" });
  };
  const activeRecords = records.filter((record) => !record.archivedAt).sort(compareCatalogue);
  const archivedRecords = records.filter((record) => Boolean(record.archivedAt)).sort(compareCatalogue);
  const baseRecords=archivedView?archivedRecords:activeRecords;
  const pricingBySpecies=new Map<string,string>();
  let pricingAvailable=Boolean(db);
  if(db){
    for(let offset=0;;offset+=500){
      const result=await db.from("market_price_summary").select("species_id,last_observed").order("species_id").order("country").order("quantity").range(offset,offset+499);
      if(result.error){pricingAvailable=false;break;}
      for(const row of result.data||[]){const prior=pricingBySpecies.get(row.species_id);if(!prior||Date.parse(row.last_observed)>Date.parse(prior))pricingBySpecies.set(row.species_id,row.last_observed);}
      if((result.data||[]).length<500)break;
    }
  }
  const region=params.region&&Object.prototype.hasOwnProperty.call(markets,params.region)?params.region:"all";
  const regional=new Map<string,{vendors:number;listings:number}>();
  const globalCoverage=new Map<string,Map<string,number>>();
  let regionalAvailable=Boolean(db);
  if(db){for(let offset=0;;offset+=500){const result=await db.from("market_unit_summary").select("species_id,country,vendors,listings").order("species_id").order("country").range(offset,offset+499);if(result.error){regionalAvailable=false;break;}for(const row of result.data||[]){const coverage=globalCoverage.get(row.species_id)||new Map<string,number>();coverage.set(row.country,Number(row.vendors));globalCoverage.set(row.species_id,coverage);if(row.country===region)regional.set(row.species_id,{vendors:Number(row.vendors),listings:Number(row.listings)});}if((result.data||[]).length<500)break;}}
  const marketCount=(id:string)=>Object.keys(markets).filter(country=>(globalCoverage.get(id)?.get(country)||0)>0).length;
  const weakCount=(id:string)=>Object.keys(markets).filter(country=>(globalCoverage.get(id)?.get(country)||0)<5).length;
  const vendorCount=(id:string)=>region==="all"?Object.keys(markets).reduce((sum,country)=>sum+Math.min(5,globalCoverage.get(id)?.get(country)||0),0):regional.get(id)?.vendors||0;
  const confidence=(id:string)=>{if(!regionalAvailable)return "Unavailable";if(region==="all")return marketCount(id)===0?"No pricing":weakCount(id)>0?"Needs coverage":"Covered";const n=vendorCount(id);return n===0?"No pricing":n<3?"Very low":n<5?"Low":n<10?"Moderate":n<20?"High":"Very high";};
  const unsupportedCount=(r:(typeof records)[number])=>speciesResearchCoverage(r).filter(f=>f.status==="Researched · unsupported").length;
  const gaps=(r:(typeof records)[number])=>speciesResearchCoverage(r).filter(f=>f.status==="Missing / unconfirmed").length;
  const missingPricing=(record:(typeof records)[number])=>record.status==="published"&&record.kind==="species"&&(regionalAvailable?(region==="all"?weakCount(record.id)>0:vendorCount(record.id)<5):!pricingBySpecies.has(record.id));
  const filteredRecords=params.research==="missing-fields"?baseRecords.filter(r=>speciesResearchCoverage(r).some(f=>f.status==="Missing / unconfirmed")):params.research==="missing-care"?baseRecords.filter(record=>!speciesCoreCare(record).ready):params.research==="missing-pricing"&&pricingAvailable?baseRecords.filter(missingPricing):baseRecords;
  const query=(params.q||"").trim().toLowerCase();
  const visibleRecords=filteredRecords.filter(r=>!query||[r.commonName,r.scientificName,r.morph,r.catalogueNumber].join(" ").toLowerCase().includes(query));
  if(params.sort==="confidence"&&regionalAvailable)visibleRecords.sort((a,b)=>(region==="all"?weakCount(b.id)-weakCount(a.id):0)||vendorCount(a.id)-vendorCount(b.id)||compareCatalogue(a,b));
  if(params.sort==="priority")visibleRecords.sort((a,b)=>(regionalAvailable?(region==="all"?vendorCount(a.id)-vendorCount(b.id):Math.min(vendorCount(a.id),10)-Math.min(vendorCount(b.id),10)):0)+gaps(b)-gaps(a)||compareCatalogue(a,b));
  if(params.sort==="research")visibleRecords.sort((a,b)=>gaps(b)-gaps(a)||compareCatalogue(a,b));
  const filterHref=(research:string,sort=params.sort||"catalogue")=>"/admin/species?"+new URLSearchParams({view:archivedView?"archived":"active",research,region,sort,q:params.q||""}).toString();
  const selected = params.record ? visibleRecords.find((record) => record.id === params.record) : visibleRecords[0];
  const readiness = selected ? speciesReadiness(selected) : null;
  const selectedCoverage=db&&selected?await db.from("market_unit_summary").select("country,vendors,listings").eq("species_id",selected.id):null;
  const regionalCoverage=selectedCoverage&&!selectedCoverage.error?Object.keys(markets).map(country=>{const row=selectedCoverage.data?.find(r=>r.country===country);return {country,vendors:Number(row?.vendors||0),listings:Number(row?.listings||0)};}):[];

  return <main className={`admin-shell admin-ledger-desk ${styles.ownerSpeciesPage}`}>
    <OwnerDeskHeader area="Owner tools" title="Species Desk" description="Manage your Index and research." icon="leaf" actions={[]}/>

    <div className={styles.deskMetrics}><Link href="/admin/species"><strong>{activeRecords.length}</strong><small>Species</small></Link><Link href="/admin/species?research=missing-care"><strong>{activeRecords.filter(r=>!speciesCoreCare(r).ready).length}</strong><small>Need care</small></Link><Link href="/admin/species?research=missing-pricing"><strong>{pricingAvailable?activeRecords.filter(missingPricing).length:"—"}</strong><small>Weak pricing</small></Link></div><PortalShortcutDock portal="species-desk" label="Species Desk shortcuts" scope="owner" defaults={["index","gaps","queue","vendors","new","studio"]} features={[{id:"index",label:"Index",icon:"book",href:"/ledger"},{id:"gaps",label:"Research gaps",icon:"search",href:"/admin/species?research=missing-fields"},{id:"queue",label:"Queue",icon:"note",href:"/admin/species?queue=active#research-queue"},{id:"vendors",label:"Vendors",icon:"vendor",href:"/account/owner-tools/market-insights?tools=1"},{id:"new",label:"New species",icon:"edit",href:"/admin/species#new-species"},{id:"studio",label:"Owner tools",icon:"grid",href:"/account/owner-tools"}]}/>
    <details id="research-queue" open={!!params.queue} className={styles.optionalSection}><summary>Saved research queue</summary><ResearchQueue view={params.queue}/></details>
    <div className="admin-ledger-layout">
      <aside className={styles.cataloguePanel}>
        <div className={styles.catalogueCount}><span>{params.q||params.research?"Matching records":archivedView?"Archived records":"Active records"}</span><strong>{visibleRecords.length}</strong></div>
        <div className={styles.catalogueFilters}><Link className={!archivedView ? "is-active" : ""} href="/admin/species">Active · {activeRecords.length}</Link><Link className={archivedView ? "is-active" : ""} href="/admin/species?view=archived">Archived · {archivedRecords.length}</Link></div>
        <div className={styles.catalogueFilters}><Link aria-current={!params.research?"page":undefined} href={filterHref("")}>All research</Link><Link aria-current={params.research==="missing-care"?"page":undefined} href={filterHref("missing-care","research")}>Need care · {baseRecords.filter(r=>!speciesCoreCare(r).ready).length}</Link>{pricingAvailable?<Link aria-current={params.research==="missing-pricing"?"page":undefined} href={filterHref("missing-pricing","confidence")}>Weak pricing · {baseRecords.filter(missingPricing).length}</Link>:<small>Pricing coverage unavailable</small>}<Link aria-current={params.research==="missing-fields"?"page":undefined} href={filterHref("missing-fields","research")}>Research gaps</Link></div><div className={styles.priorityActions}><Link href={filterHref("","priority")}>Start priority research →</Link><Link href={filterHref("","confidence")}>Weakest markets →</Link></div>
        <form method="get" className={styles.catalogueSearch}><input type="hidden" name="view" value={archivedView?"archived":"active"}/><input type="hidden" name="research" value={params.research||""}/><label><span>Search species</span><input name="q" defaultValue={params.q||""} placeholder="Name, morph or catalogue number"/></label><label><span>Market region</span><select name="region" defaultValue={region}><option value="all">All regions</option>{Object.entries(markets).map(([country,currency])=><option key={country} value={country}>{country} · {currency}</option>)}</select></label><label><span>Sort by</span><select name="sort" defaultValue={params.sort||"catalogue"}><option value="catalogue">Catalogue</option><option value="priority">Research priority</option><option value="confidence">Lowest pricing confidence</option><option value="research">Most missing fields</option></select></label><button className="button button-primary" type="submit">Apply</button></form><nav className={styles.compactRecordLinks} aria-label="Species records">{visibleRecords.map((record) => <Link className={record.id === selected?.id ? "is-active" : ""} href={`/admin/species?view=${archivedView ? "archived" : "active"}&research=${encodeURIComponent(params.research||"")}&q=${encodeURIComponent(params.q||"")}&region=${encodeURIComponent(region)}&sort=${encodeURIComponent(params.sort||"")}&record=${encodeURIComponent(record.id)}&tab=Research#species-workspace`} prefetch={false} key={record.id}><div className={styles.recordThumb}>{(record.image||galleryThumbs[record.id])?<img loading="lazy" src={record.image||galleryThumbs[record.id]} alt=""/>:<span>SP</span>}</div><div><b>{speciesDisplayName(record)}</b><em>{speciesScientificName(record)}</em><small>{record.catalogueNumber} · {record.status}</small><div className={styles.recordSignals}><span data-confidence={confidence(record.id)}>{region==="all"?"Global":region} · {confidence(record.id)}</span><small>{regionalAvailable?(region==="all"?marketCount(record.id)+"/"+Object.keys(markets).length+" markets · "+weakCount(record.id)+" weak · ":vendorCount(record.id)+" sellers · "):""}{gaps(record)} gaps{unsupportedCount(record)>0?` · ${unsupportedCount(record)} unsupported`:""}</small></div></div><span aria-hidden="true">›</span></Link>)}</nav>
        {!archivedView ? <form id="new-species" className={styles.newSpeciesActions} action={createSpeciesRecord}><button className="button button-outline" name="organismGroup" value="isopod" type="submit">+ New isopod record</button><button className="button button-outline" name="organismGroup" value="springtail" type="submit">+ New springtail record</button></form> : null}
      </aside>

      {selected ? <section id="species-workspace" className={`admin-record-editor ${styles.editor}`} key={selected.id}>
        <header className={styles.compactSpeciesHead}>{(selected.image||galleryThumbs[selected.id])?<img src={selected.image||galleryThumbs[selected.id]} alt={selected.imageAlt||speciesDisplayName(selected)} style={{objectPosition:`${selected.imagePositionX??50}% ${selected.imagePositionY??50}%`}}/>:<div className={styles.speciesFallback} aria-label="No photo">SP</div>}<div><small>{selected.catalogueNumber}</small><h2>{speciesDisplayName(selected)}</h2><p>{selected.scientificName||speciesRecordLabel(selected)}</p><small>Last saved {new Date(selected.updatedAt).toLocaleDateString("en-CA")}</small></div></header>
        {params.saved ? <OwnerDeskNotice kind="success">Record saved. The Ledger and search index now use this version.</OwnerDeskNotice> : null}
        {params.created ? <OwnerDeskNotice kind="success">Blank record created. Its permanent ID will not change.</OwnerDeskNotice> : null}
        {params.error ? <OwnerDeskNotice kind="error">{params.error}</OwnerDeskNotice> : null}
<SpeciesDeskTabs initialTab={params.review==="singles"||params.tab==="Market"?"Market":params.tab==="Research"?"Research":"Overview"} overview={<>        <div className={styles.deskCompletion}><strong>Research coverage</strong><span>{region==="all"?"Global":region} pricing coverage: {confidence(selected.id)}{regionalAvailable?(region==="all"?` · ${marketCount(selected.id)}/${Object.keys(markets).length} markets · ${weakCount(selected.id)} weak or missing`:` · ${vendorCount(selected.id)} independent seller identities`):""}</span><small>Confidence is a seller-coverage indicator, not independent verification of accuracy.</small>{region==="all"&&regionalAvailable?<details><summary>Regional breakdown</summary>{Object.keys(markets).sort((a,b)=>(globalCoverage.get(selected.id)?.get(a)||0)-(globalCoverage.get(selected.id)?.get(b)||0)).map(country=><div className={styles.coverageRow} key={country}><strong>{country}</strong><small>{globalCoverage.get(selected.id)?.get(country)||0} sellers</small></div>)}</details>:null}<span>Core care: {speciesCoreCare(selected).ready?"Recorded":"Incomplete"} · Current pricing: {!pricingAvailable?"Unavailable":pricingBySpecies.has(selected.id)?"Available":"No current estimate"}</span><small>Last current price observation: {pricingAvailable&&pricingBySpecies.has(selected.id)?new Date(pricingBySpecies.get(selected.id)!).toLocaleDateString("en-CA",{timeZone:"UTC"}):"Not available"} · Record last saved: {new Date(selected.updatedAt).toLocaleDateString("en-CA")}</small></div>
</>} research={<>        <CombinedSpeciesResearch record={selected} regionalCoverage={regionalCoverage} missingFields={speciesResearchCoverage(selected).filter(field=>field.status==="Missing / unconfirmed").map(field=>field.key)} vendors={vendors} identity={{id:selected.id,commonName:selected.commonName,scientificName:selected.scientificName,morph:selected.morph,organismGroup:selected.organismGroup,identification:selected.identification}} marketEnabled={selected.status==="published"&&selected.kind==="species"&&!selected.archivedAt}/>
<SpeciesIdentificationResearch record={{id:selected.id,commonName:selected.commonName,scientificName:selected.scientificName,morph:selected.morph,organismGroup:selected.organismGroup,identification:selected.identification}}/>
</>} evidence={<>        <details className={styles.optionalSection}><summary>Field-by-field research coverage</summary><p>Recorded fields are not independently verified. Unsupported fields have documented evidence limitations and are excluded from the outstanding research count.</p><p>{gaps(selected)} need research · {unsupportedCount(selected)} researched but unsupported</p><p>Last care review: {selected.lastReviewed||"Not recorded"}</p><div className={styles.coverageRows}>{speciesResearchCoverage(selected).map(field=><div key={field.key} className={styles.coverageRow}><strong>{field.label}</strong><small>{field.status}{field.status==="Researched · unsupported"?` — ${(selected.evidenceNotes||"").split(/\r?\n/).find(line=>line.startsWith("Unsupported: "+field.key+" — "))?.split(" — ").slice(1).join(" — ")||""}`:""}</small></div>)}</div></details>
</>} market={<>        {selected.status==="published"&&selected.kind==="species"&&!selected.archivedAt?<details open id="combined-market-review" className={styles.optionalSection}><summary>Market research · {speciesDisplayName(selected)}</summary><MarketQuickImport records={[{id:selected.id,commonName:selected.commonName,scientificName:selected.scientificName,morph:selected.morph}]} scoped vendors={vendors}/><SpeciesMarketEvidence selected={selected} singleReview={params.review==="singles"}/></details>:null}
</>} profile={<>        <form id="ledger-species-editor" className={`admin-species-form ${styles.speciesForm}`} action={saveSpeciesRecord} key={selected.id}>
          <LedgerUnsavedGuard />
          <input type="hidden" name="id" value={selected.id} />
          <p className={styles.editingNotice}>Editing <strong>{speciesDisplayName(selected)}</strong> · {selected.catalogueNumber}</p>
          <div className={styles.deskQuickBar}>
            <div className={styles.deskCompletion} role="status"><strong>{readiness?.ready ? "Ready for review" : "Entry in progress"}</strong><span>{readiness?.ready ? "Core snapshot filled — verify accuracy before publishing." : `Still useful to add: ${readiness?.missing.slice(0,3).join(", ")}${(readiness?.missing.length||0)>3?"…":""}`}</span></div>
            <div className={styles.deskQuickActions}>
              <Link className={styles.previewLink} href={`/ledger/${selected.slug}?ownerPreview=1`} target="_blank" rel="noopener noreferrer">Preview species ↗</Link>
              <button className="button button-primary" type="submit">Save changes</button>
            </div>
          </div>
          <LedgerQuickImport recordId={selected.id} />
          <LedgerDeskWorkflow recordId={selected.id}>
          <div data-ledger-stage="identity" id="ledger-stage-identity">
          <fieldset id="ledger-identity"><legend>Identity</legend><div className="admin-form-grid two"><label><span>Common name</span><input name="commonName" defaultValue={selected.commonName} placeholder="Leave blank until assigned" /></label><label><span>Scientific name</span><input name="scientificName" defaultValue={selected.scientificName} placeholder="Leave blank until assigned" /></label><label><span>Organism group</span><select name="organismGroup" defaultValue={selected.organismGroup==="springtail"?"springtail":"isopod"}><option value="isopod">Isopods</option><option value="springtail">Springtails (Collembola)</option></select><small>Springtails have their own Ledger category and are not isopods.</small></label><label><span>Genus</span><input name="genus" list="ledger-genus-options" defaultValue={selected.genus} placeholder="Select or type confirmed genus" /><datalist id="ledger-genus-options">{[...new Set(records.map(r=>r.genus).filter(Boolean))].sort().map(genus=><option key={genus} value={genus}/>)}</datalist><small>Suggestions from your existing records. Verify scientific identification before selecting.</small></label><label><span>Species</span><input name="species" defaultValue={selected.species} /></label><label><span>Morph or variety</span><input name="morph" defaultValue={selected.morph} /></label></div></fieldset>
          </div>
          <div data-ledger-stage="profile" id="ledger-stage-profile">
          <div id="ledger-profile" className={styles.workflowSection}>
            <div className={styles.workflowSectionHeading}>Species profile <small>One primary About description; catalogue excerpt is automatic</small></div>
            <fieldset aria-label="Species profile description">
              <label><span>About · public species introduction</span><textarea name="about" defaultValue={selected.about} rows={4} placeholder="Brief description of what makes this species recognizable and interesting." /></label>
              <input type="hidden" name="summary" value={selected.summary} /><small>Catalogue cards use an automatic excerpt of About. Existing legacy summaries are retained as fallback until reviewed.</small>
            </fieldset>
          </div>
          </div>
          <div data-ledger-stage="status" id="ledger-stage-status">
          <fieldset id="ledger-status"><legend>Record control</legend><div className="admin-form-grid three"><label><span>Record type</span><select name="kind" defaultValue={selected.kind}><option value="species">Species record</option><option value="photo-test">Temporary photo test</option></select></label><label><span>Identity status</span><select name="identityStatus" defaultValue={selected.identityStatus}><option value="unassigned">Unassigned</option><option value="provisional">Provisional</option><option value="verified">Verified</option></select></label><label><span>Publication</span><select name="status" defaultValue={selected.archivedAt ? "archived" : selected.status}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label></div><div className="admin-form-grid two"><label><span>Catalogue number</span><input name="catalogueNumber" defaultValue={selected.catalogueNumber} /></label><label><span>URL slug</span><input name="slug" defaultValue={selected.slug} /></label></div></fieldset>
          </div>
          <div data-ledger-stage="photo" id="ledger-stage-photo">
          <div id="ledger-photo" className={styles.workflowSection}><div className={styles.workflowSectionHeading}>Photography <small>Upload, crop, and describe the specimen</small></div><fieldset aria-label="Photography and summary"><AdminPhotoEditor officialPhotos={officialPhotos} key={selected.id} image={selected.image} imagePositionX={selected.imagePositionX} imagePositionY={selected.imagePositionY} imageZoom={selected.imageZoom} /><label className="admin-check-control"><input type="checkbox" name="approveShopReferenceImage" value="yes" defaultChecked={Boolean(selected.image&&selected.approvedShopReferenceImage===selected.image)}/><span>Allow this photograph in Shop listings (I own it or have commercial reuse permission). Review this choice when replacing the photo.</span></label><label><span>Accessible image description</span><input name="imageAlt" defaultValue={selected.imageAlt} placeholder="Describe the visible specimen without guessing its identity" /></label></fieldset></div>
          </div>
          <div data-ledger-stage="traits" id="ledger-stage-traits">
          <div id="ledger-traits" className={styles.workflowSection}>
            <div className={styles.workflowSectionHeading}>Notable traits <small>Up to five defined biological characteristics, including feeding traits</small></div>
            <fieldset aria-label="Notable traits">
              <NotableTraitPicker key={selected.id} initialTraits={selected.notableTraits || []} />
            </fieldset>
          </div>
          </div>
          <div data-ledger-stage="care" id="ledger-stage-care">
          <div id="ledger-care" className={styles.workflowSection}>
            <div className={styles.workflowSectionHeading}>At a glance <small>General species tendencies · quick reference, not care instructions</small></div>
            <fieldset aria-label="General species snapshot">
              <p className={styles.editingNotice}>Choose the broad tendencies supported by your research. Keep the details in guides, not in every Ledger entry.</p>
              <div className="admin-form-grid two">
                <label><span>Care level</span><select name="careLevel" defaultValue={selected.careLevel}>{["","Beginner","Intermediate","Advanced","Expert"].map(value=><option key={value} value={value}>{value||"Unspecified"}</option>)}{selected.careLevel&&!["","Beginner","Intermediate","Advanced","Expert"].includes(selected.careLevel)?<option value={selected.careLevel}>{selected.careLevel} (existing)</option>:null}</select></label>
                <label><span>Legacy moisture tendency</span><select name="moistureProfile" defaultValue={selected.moistureProfile||""}>
                  <option value="">Unspecified</option><option value="dry-leaning">Drier side</option><option value="dry-balanced">Dry to balanced</option><option value="balanced">Balanced</option><option value="balanced-moist">Balanced to moist</option><option value="moist-leaning">Moister side</option>
                </select><small>Existing single-point reference; a reviewed range below takes priority on the profile. Not a humidity percentage.</small></label>
                <div className={styles.moistureRangeEditor}>
                  <strong>Recommended substrate moisture range</strong>
                  <small>Choose the general range supported by husbandry references. This is not an exact relative humidity percentage or experimentally measured preference.</small>
                  <div className={styles.moistureRangeFields}>
                    <label><span>Drier end</span><select name="moistureRangeStart" defaultValue={selected.moistureRangeStart ?? ""}>
                      <option value="">Not yet reviewed</option><option value="1">1 · Drier area (not bone-dry)</option><option value="2">2 · Slightly damp</option><option value="3">3 · Moderate</option><option value="4">4 · Damp</option><option value="5">5 · Very moist (not waterlogged)</option>
                    </select></label>
                    <label><span>Damper end</span><select name="moistureRangeEnd" defaultValue={selected.moistureRangeEnd ?? ""}>
                      <option value="">Not yet reviewed</option><option value="1">1 · Dry</option><option value="2">2 · Slightly damp</option><option value="3">3 · Moderate</option><option value="4">4 · Damp</option><option value="5">5 · Very damp</option>
                    </select></label>
                  </div>
                  <small>Set both ends or leave both unreviewed. This is a relative substrate-dampness scale, not the proportion of the enclosure to wet. “Drier” never means bone-dry and “moist” does not mean the entire bin.</small>
                </div>
                <label><span>Temperature · approximate</span><input name="temperature" defaultValue={selected.temperature} placeholder="e.g. 20–26°C" /></label>
                <label><span>Ventilation</span><select name="ventilation" defaultValue={selected.ventilation}>{["","Low","Moderate","High"].map(value=><option key={value} value={value}>{value||"Unspecified"}</option>)}{selected.ventilation&&!["","Low","Moderate","High"].includes(selected.ventilation)?<option value={selected.ventilation}>{selected.ventilation} (existing)</option>:null}</select></label>
                <label><span>Activity</span><select name="activity" defaultValue={selected.activity||""}>{["","Shy","Moderate","Active","Very Active"].map(value=><option key={value} value={value}>{value||"Unspecified"}</option>)}{selected.activity&&!["","Shy","Moderate","Active","Very Active"].includes(selected.activity)?<option value={selected.activity}>{selected.activity} (existing)</option>:null}</select></label>
                <label><span>Reproduction</span><select name="reproduction" defaultValue={selected.reproduction||""}>{["","Slow","Moderate","Fast","Prolific"].map(value=><option key={value} value={value}>{value||"Unspecified"}</option>)}{selected.reproduction&&!["","Slow","Moderate","Fast","Prolific"].includes(selected.reproduction)?<option value={selected.reproduction}>{selected.reproduction} (existing)</option>:null}</select></label>
                
              </div>
              <details className={styles.optionalSection}><summary>Optional feeding and substrate <small>Only when a concise general note adds value</small></summary>
                <div className="admin-form-grid two">
                  <label><span>Feeding overview</span><textarea name="feeding" defaultValue={selected.feeding} rows={3} /></label>
                  <label><span>Substrate overview</span><textarea name="substrate" defaultValue={selected.substrate} rows={3} /></label>
                </div>
              </details>
            </fieldset>
          </div>
          </div>
          <div data-ledger-stage="notes" id="ledger-stage-notes">
          <div id="ledger-notes" className={styles.workflowSection}><div className={styles.workflowSectionHeading}>Editorial notes <small>Internal keeper notes and reference links</small></div><fieldset aria-label="Editorial notes"><label><span>Keeper notes</span><textarea name="keeperNotes" defaultValue={selected.keeperNotes} rows={7} /></label><label><span>Field Guide links · one path per line</span><textarea name="fieldGuideLinks" defaultValue={selected.fieldGuideLinks.join("\n")} rows={4} /></label></fieldset><SpeciesResearchEditor record={selected}/></div>
          </div>
          </LedgerDeskWorkflow>

        </form>
        <form className="admin-archive-form" action={toggleSpeciesArchive}><input type="hidden" name="id" value={selected.id} /><div><strong>{selected.archivedAt ? "Restore this record" : "Archive this record"}</strong><p>{selected.archivedAt ? "Restoring returns it to the active Ledger desk and private preview." : "Archiving hides it from the Ledger and search without deleting its data or photograph."}</p></div><button className="button button-outline" type="submit">{selected.archivedAt ? "Restore record" : "Archive record"}</button></form>
</>}/>
      </section> : <section className="admin-record-editor"><p>{params.record ? "The selected record was not found in this view. Choose another species from the list." : "No species records exist yet."}</p></section>}
    </div>
  </main>;
}
