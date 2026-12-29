import type {SpeciesRecord} from "@/data/species";
import {IMPORT_FIELDS, parseSpeciesImport} from "@/lib/species-quick-import";
import {applicableIdentificationFields, mergeIdentification} from "@/lib/species-identification";
import {parseIdentificationImport} from "@/lib/species-identification-import";
import {reviewMarketImport} from "@/lib/market-quick-import";
import {generateSpeciesSearchTags} from "@/lib/species-search-tags";

function message(error: unknown) {
  return error instanceof Error ? error.message : "Invalid research";
}

export function reviewSpeciesResearch(raw: string, record: SpeciesRecord, replace: boolean) {
  if (raw.length > 710000) throw Error("Research exceeds 710,000 characters.");
  if (/^PodScape (Leaf Ledger|Index)/i.test(raw.trimStart())) throw Error("This is the research prompt. Paste the JSON answer returned by your research tool, then validate again.");
  let data = JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, ""));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Expected a research object.");
  if (data.speciesId !== undefined && data.speciesId !== record.id) throw Error("Species ID must match this record.");
  if (record.requestedName && data.speciesId !== record.id) throw Error("Copy the prompt from this request’s record. The result must include its record ID.");
  if (data.schemaVersion === 1 && Array.isArray(data.species)) data = {speciesId: record.id, market: data};
  else if (data.identification?.version === 1 && data.organismGroup && !data.care && !data.market)
    data = {speciesId: data.speciesId, identification: data};
  else if (!data.care && !data.identification && !data.market && ((data.commonName === record.commonName && data.scientificName === record.scientificName) || (record.status === "draft" && !record.commonName && !record.scientificName && [data.commonName, data.scientificName].some(name => typeof name === "string" && name.trim()))))
    data = {speciesId: record.id, care: data};
  const blankDraft = record.status === "draft" && !record.commonName && !record.scientificName;
  const warnings: string[] = [];
  if (record.requestedName && !record.commonName && typeof data.care?.commonName === "string") {
    const notes = String(data.care.evidenceNotes ?? "").split(/\r?\n/);
    const sources = String(data.care.researchSources ?? "").split(/\r?\n/).map(url => url.trim()).filter(url => /^https?:\/\//i.test(url));
    const mapped = notes.some(line => /\bcommonName\b/i.test(line) && sources.some((url, index) =>
      line.includes(url) || [...line.matchAll(/\[([\d,\s]+)\]/g)].some(match => match[1].split(",").some(n => Number(n.trim()) === index + 1))));
    if (!mapped || notes.some(line => /^Unsupported:\s*commonName\s*—/i.test(line.trim()))) {
      delete data.care.commonName;
      warnings.push("Common name skipped. Cite a source that uses this name for this species, or leave it blank.");
    }
  }
  const hasIncomingName = [data.care?.commonName, data.care?.scientificName].some(name => typeof name === "string" && name.trim());
  if (blankDraft && !hasIncomingName) throw Error("This draft needs a supported common or scientific name in the care section before research can be saved.");
  if (data.identification?.speciesId !== undefined && data.identification.speciesId !== record.id) throw Error("Identification belongs to a different species record.");
  const group = record.organismGroup || "isopod";
  if ([data.care?.organismGroup, data.identification?.organismGroup].some(value => value !== undefined && value !== group)) throw Error("The research organism group differs from this record.");
  for (const key of ["commonName", "scientificName", "morph"] as const) {
    if (data.care?.[key] !== undefined && data.care[key] !== record[key] && !(record.status === "draft" && !record[key])) throw Error("Research identity differs from the record: " + key);
  }
  if (blankDraft && hasIncomingName && !data.market) {
    data.speciesId ??= record.id;
    if (data.identification && typeof data.identification === "object" && data.identification.speciesId === undefined)
      data.identification.speciesId = record.id;
  }
  if (data.speciesId !== record.id) throw Error("Species ID must match this record.");
  if (!data.care && !data.identification && !data.market) throw Error("Provide care, identification or market research.");

  const next = {...record};
  const care: {field: string; label: string; before: string; after: string}[] = [];
  if (data.care) {
    try {
      if (typeof data.care !== "object" || Array.isArray(data.care)) throw Error("Expected a care object.");
      const parsed = parseSpeciesImport(JSON.stringify({...data.care, organismGroup: group}));
      warnings.push(...parsed.warnings);
      if (parsed.error) throw Error(parsed.error);
      for (const [field, label] of IMPORT_FIELDS) {
        const incoming = parsed.values[field];
        const old = record[field as keyof SpeciesRecord];
        const before = Array.isArray(old) ? old.join("\n") : String(old ?? "");
        if (!incoming || field === "organismGroup" || before === incoming || (before.trim() && !replace)) continue;
        care.push({field, label, before, after: incoming});
      }
      for (const [min,max] of [["humidityMin","humidityMax"],["broodMin","broodMax"],["moistureRangeStart","moistureRangeEnd"]] as const) {
        const low = care.find(item=>item.field===min)?.after ?? record[min];
        const high = care.find(item=>item.field===max)?.after ?? record[max];
        if (low != null && low !== "" && high != null && high !== "" && Number(low)>Number(high)) {
          for (let i=care.length-1;i>=0;i--) if (care[i].field===min || care[i].field===max) care.splice(i,1);
          warnings.push(min+" and "+max+" conflict with the resulting record. Range skipped.");
        }
      }
      for (const {field, after} of care) {
        const value = ["fieldGuideLinks","notableTraits"].includes(field) ? after.split("\n") :
          ["moistureRangeStart","moistureRangeEnd"].includes(field) ? Number(after) : after;
        Object.assign(next, {[field]: value});
      }
      if (blankDraft && (next.commonName || next.scientificName) && record.slug.startsWith("draft-")) {
        const slug = (next.scientificName ? [next.scientificName,next.morph].filter(Boolean).join(" ") : next.commonName).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100);
        if (slug) { next.slug = slug; care.push({field:"slug",label:"Generated URL slug",before:record.slug,after:slug}); }
        if (next.identityStatus === "unassigned") { next.identityStatus = "provisional"; care.push({field:"identityStatus",label:"Identity status",before:"unassigned",after:"provisional"}); }
      }
      if (next.genus !== record.genus || next.species !== record.species || next.slug !== record.slug) next.tags = generateSpeciesSearchTags(next);
    } catch (error) { warnings.push("Care: " + message(error)); }
  }
  if (data.identification && (!blankDraft || next.commonName || next.scientificName)) {
    const result = parseIdentificationImport(JSON.stringify(data.identification), record.id, group);
    warnings.push(...result.warnings);
    if (result.error) warnings.push("Identification: " + result.error);
    else if (result.data) next.identification = mergeIdentification(record.identification, result.data, replace);
  }
  else if (data.identification) warnings.push("Add a supported common or scientific name to the draft or care section before importing identification.");
  const claims = applicableIdentificationFields(group).flatMap(field => {
    const claim = next.identification?.claims[field.key];
    return claim && JSON.stringify(claim) !== JSON.stringify(record.identification?.claims[field.key])
      ? [{label: field.label, claim}] : [];
  });
  let rows: ReturnType<typeof reviewMarketImport>["rows"] = [];
  if (data.market) {
    try {
      if (record.status !== "published" || record.archivedAt || record.kind !== "species") throw Error("Pricing requires a published species.");
      const result = reviewMarketImport(JSON.stringify(data.market), [record], true);
      warnings.push(...result.issues.map(issue => "Listing "+(issue.listingIndex+1)+": "+issue.message));
      rows = result.rows;
    } catch (error) { warnings.push("Market: " + message(error)); }
  }
  return {next, care, claims, rows, warnings};
}

export async function researchReviewDigest({care, claims, rows}: ReturnType<typeof reviewSpeciesResearch>) {
  const bytes = new TextEncoder().encode(JSON.stringify([care, claims, rows]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,"0")).join("");
}
