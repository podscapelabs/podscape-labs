import {applicableIdentificationFields,type IdentificationData,type IdentificationGroup,type IdentificationKey,type IdentificationValue} from "./species-identification";
export type IdentificationObservation=Partial<Record<IdentificationKey,IdentificationValue>>;
export function rankIdentification<T extends {organismGroup?:IdentificationGroup;identification?:IdentificationData;identificationNotes?:string;about?:string;notableTraits?:string[];defensiveBehaviour?:string;adultSizeMm?:string}>(records:T[],group:IdentificationGroup,observations:IdentificationObservation,includeWeak=false){
 const fields=applicableIdentificationFields(group).filter(f=>observations[f.key]!==undefined&&f.kind!=="text");
 if(!fields.length)return [];
 return records.filter(r=>(r.organismGroup||"isopod")===group).map(record=>{
  const matches:string[]=[],conflicts:string[]=[],unknown:string[]=[],legacyMatches:string[]=[];
  const prose=[record.identificationNotes,record.about,...(Array.isArray(record.notableTraits)?record.notableTraits:[]),record.defensiveBehaviour].filter(Boolean).join(". ").toLowerCase().replace(/gray/g,"grey");
  const positive=(term:string)=>{const aliases:Record<string,string>={spotted:"spots?|spotted|speckled",banded:"bands?|banded",striped:"stripes?|striped",granulated:"granulated|granular|granules",spiny:"spiny|spines",grey:"grey"};const pattern=aliases[term]||term;return prose.split(/[.;!?]/).map(sentence=>sentence.split(/\b(?:replacing|where ordinary|distinguish from|in contrast to|instead of|unlike|compared (?:with|to)|rather than|versus|as opposed to)\b/)[0]).some(sentence=>! /\b(?:not|never|without|unlike|no|lacks?|cannot|rarely|compared|similar to|rather than|other morphs)\b/.test(sentence)&&new RegExp("\\b(?:"+pattern+")\\b","i").test(sentence))};
  for(const f of fields){
   const claim=record.identification?.claims[f.key];const observed=observations[f.key];
   if(observed===undefined)continue;
   if(claim?.status!=="supported"){
    if(!claim&&["primaryColours","secondaryColours","patterns","bodyShape","surfaceTexture","sheen"].includes(f.key)&&Array.isArray(observed)&&observed.every(positive))legacyMatches.push(f.label);
    else if(!claim&&f.key==="adultLengthMm"&&typeof observed==="object"&&!Array.isArray(observed)&&/^\d+(?:\.\d+)?$/.test(record.adultSizeMm||"")&&Math.abs(Number(record.adultSizeMm)-observed.min)<=Math.max(1,observed.min*.15))legacyMatches.push(f.label);
    if(!legacyMatches.includes(f.label))unknown.push(f.label);continue
   }
   const value=claim.value;
   const match=Array.isArray(value)&&Array.isArray(observed)?observed.every(v=>value.includes(v)):typeof value==="string"&&typeof observed==="string"?value===observed:typeof value==="object"&&!Array.isArray(value)&&typeof observed==="object"&&!Array.isArray(observed)?value.min<=observed.max&&observed.min<=value.max:false;
   (match?matches:conflicts).push(f.label);
  }
  const matched=matches.length+legacyMatches.length;
  const colourFields=fields.filter(f=>f.key==="primaryColours"||f.key==="secondaryColours");
  const colourComplete=colourFields.every(f=>matches.includes(f.label)||legacyMatches.includes(f.label));
  const tier=matched===fields.length?"strong":matched>=2&&colourComplete?"possible":"weak";
  return {record,matches,conflicts,unknown,legacyMatches,tier};
 }).filter(r=>!r.conflicts.length&&r.matches.length+r.legacyMatches.length>0&&(includeWeak||r.tier!=="weak")).sort((a,b)=>(b.matches.length+b.legacyMatches.length)-(a.matches.length+a.legacyMatches.length)||b.matches.length-a.matches.length);
}
