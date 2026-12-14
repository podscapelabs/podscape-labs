import {applicableIdentificationFields, type IdentificationGroup, type IdentificationData} from "./species-identification";

export function identificationCoverage(group:IdentificationGroup,data?:IdentificationData){
 const fields=applicableIdentificationFields(group);
 const supported=fields.filter(f=>data?.claims[f.key]?.status==="supported");
 const unsupported=fields.filter(f=>data?.claims[f.key]?.status==="unsupported");
 const missing=fields.filter(f=>!data?.claims[f.key]);
 return {total:fields.length,supported:supported.length,unsupported:unsupported.length,missing:missing.length,complete:missing.length===0};
}

export function identificationResearchPrompt(record:{id:string;commonName:string;scientificName:string;morph:string;organismGroup?:IdentificationGroup;identification?:IdentificationData},missingOnly=false){
 const group=record.organismGroup==="springtail"?"springtail":"isopod";
 const fields=applicableIdentificationFields(group).filter(f=>!missingOnly||!record.identification?.claims[f.key]);
 return [
 "PodScape Index — dedicated identification research.",
 "Research the exact identity below. Do not change its ID, names or morph.",
 JSON.stringify({speciesId:record.id,commonName:record.commonName,scientificName:record.scientificName,morph:record.morph,organismGroup:group}),
 "Return one JSON object: {speciesId,organismGroup,identification:{version:1,claims:{...}}}. Copy speciesId and organismGroup exactly.",
 "For each supported field use {status:'supported',value:...,evidence:{scope:'species-level' or 'morph-specific',sources:[actual HTTP(S) URLs],notes:'specific claim and source mapping'}}. Use valid JSON double quotes.",
 "For investigated but unsupported fields use {status:'unsupported',reason:'specific evidence limitation',sources:[relevant URLs if available]}. Omit uninvestigated fields.",
 "Check original taxonomic descriptions, scientific publications and reliable morph-specific photographs or breeder observations. Aim for 15 relevant independently checked sources where available; never pad or invent citations.",
 "Do not infer traits from related species, transfer wild-type colour to captive morphs, or infer inability to roll from a lack of observations. Distinguish variation from contradiction. A URL alone does not establish a claim.",
 "Only use the following applicable field keys and value formats:",
 ...fields.map(f=>f.key+" — "+f.label+" — "+(f.kind==="range"?'object with numeric min and max in mm':f.kind==="text"?'concise text, max 1500 characters':(f.kind==="multiple"?"array of ":"one of ")+f.options.join(", "))),
 "Do not output care, pricing, photos, publication status or other existing fields. Return valid JSON only."
 ].join("\n");
}
