import {applicableIdentificationFields,type IdentificationData,type IdentificationGroup,type IdentificationKey,type IdentificationValue} from "./species-identification";
export type IdentificationObservation=Partial<Record<IdentificationKey,IdentificationValue>>;
export function rankIdentification<T extends {organismGroup?:IdentificationGroup;identification?:IdentificationData}>(records:T[],group:IdentificationGroup,observations:IdentificationObservation){
 const fields=applicableIdentificationFields(group).filter(f=>observations[f.key]!==undefined&&f.kind!=="text");
 if(!fields.length)return [];
 return records.filter(r=>(r.organismGroup||"isopod")===group).map(record=>{
  const matches:string[]=[],conflicts:string[]=[],unknown:string[]=[];
  for(const f of fields){
   const claim=record.identification?.claims[f.key];const observed=observations[f.key];
   if(observed===undefined)continue;
   if(claim?.status!=="supported"){unknown.push(f.label);continue}
   const value=claim.value;
   const match=Array.isArray(value)&&Array.isArray(observed)?observed.every(v=>value.includes(v)):typeof value==="string"&&typeof observed==="string"?value===observed:typeof value==="object"&&!Array.isArray(value)&&typeof observed==="object"&&!Array.isArray(observed)?value.min<=observed.max&&observed.min<=value.max:false;
   (match?matches:conflicts).push(f.label);
  }
  return {record,matches,conflicts,unknown};
 }).filter(r=>r.matches.length>0).sort((a,b)=>a.conflicts.length-b.conflicts.length||b.matches.length-a.matches.length);
}
