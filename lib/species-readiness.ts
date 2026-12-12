import {IMPORT_FIELDS} from "@/lib/species-quick-import";
import type {SpeciesRecord} from "@/data/species";

/** Editorial guidance only: not a substitute for a taxonomic or husbandry review. */
export function speciesReadiness(record:SpeciesRecord){
  const missing:string[]=[];
  if(!record.commonName?.trim())missing.push("common name");
  if(!record.scientificName?.trim())missing.push("scientific name");
  if(record.identityStatus==="unassigned")missing.push("identity status");
  if(!(record.about||record.summary||"").trim())missing.push("about");
  if(!record.careLevel?.trim())missing.push("care level");
  if(!record.moistureProfile?.trim())missing.push("moisture preference");
  if(!record.image)missing.push("photo");
  return {missing,ready:missing.length===0};
}

/** Coverage measures recorded fields, not scientific certainty. */
export function speciesResearchCoverage(record:SpeciesRecord){
 const fields=IMPORT_FIELDS.filter(([key])=>!["organismGroup","commonName","scientificName","genus","species","morph","keeperNotes","fieldGuideLinks","evidenceNotes","lastReviewed"].includes(key));
 const notes=record.evidenceNotes||"";
 return fields.map(([key,label])=>{
 const value=(record as unknown as Record<string,unknown>)[key];
 const notApplicable=record.organismGroup==="springtail"&&["broodAverage","broodMin","broodMax","calciumGuidance"].includes(key);
 const filled=Array.isArray(value)?value.length>0:typeof value==="number"?Number.isFinite(value):typeof value==="string"&&Boolean(value.trim());
 const unsupported=notes.split(/\r?\n/).some(line=>line.startsWith("Unsupported: "+key+" — ")&&line.length>("Unsupported: "+key+" — ").length);
 return {key,label,status:notApplicable?"Not applicable":filled?"Recorded":unsupported?"Researched · unsupported":"Missing / unconfirmed"};
 });
}

/** Care coverage is distinct from editorial publication readiness. Legacy care notes count as recorded, not verified. */
export function speciesCoreCare(record:SpeciesRecord){const missing:string[]=[];if(!(record.about||record.summary||"").trim())missing.push("about");if(!record.careLevel?.trim())missing.push("care level");if(!record.temperature?.trim())missing.push("temperature");if(!record.ventilation?.trim())missing.push("ventilation");if(!(record.moistureProfile||record.moistureGradientGuidance||record.moistureNote||record.moisture||"").trim()&&!(typeof record.moistureRangeStart==="number"&&typeof record.moistureRangeEnd==="number"))missing.push("moisture guidance");return {missing,ready:missing.length===0};}
