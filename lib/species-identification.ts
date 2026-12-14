/** Index 2.0: optional, evidence-led identification attributes.
 * Unknown is absence, never a negative observation. No legacy values are inferred.
 */
export type IdentificationGroup = "isopod" | "springtail";
const colours = ["black","grey","brown","white","cream","yellow","orange","red","pink","purple","blue","green","translucent"] as const;
export const identificationFields = [
 {key:"conglobation",label:"Rolls into a ball",groups:["isopod"],kind:"single",options:["full","partial","none"]},
 {key:"primaryColours",label:"Primary colours",groups:["isopod","springtail"],kind:"multiple",options:colours},
 {key:"secondaryColours",label:"Secondary colours",groups:["isopod","springtail"],kind:"multiple",options:colours},
 {key:"patterns",label:"Colour patterns",groups:["isopod","springtail"],kind:"multiple",options:["solid","spotted","striped","banded","mottled","marbled","pied","gradient"]},
 {key:"bodyShape",label:"Body shape",groups:["isopod","springtail"],kind:"multiple",options:["rounded","oval","elongated","flattened","domed","globular"]},
 {key:"surfaceTexture",label:"Surface texture",groups:["isopod","springtail"],kind:"multiple",options:["smooth","granulated","spiny","ridged","hairy","scaled"]},
 {key:"sheen",label:"Surface sheen",groups:["isopod","springtail"],kind:"multiple",options:["glossy","matte"]},
 {key:"uropodProjection",label:"Uropod projection",groups:["isopod"],kind:"single",options:["long","short","not protruding"]},
 {key:"furcula",label:"Furcula development",groups:["springtail"],kind:"single",options:["developed","reduced","absent"]},
 {key:"adultLengthMm",label:"Documented adult length range (mm)",groups:["isopod","springtail"],kind:"range",options:[]},
 {key:"colourPlacement",label:"Colour placement",groups:["isopod","springtail"],kind:"text",options:[]},
 {key:"antennaDetails",label:"Antenna characteristics",groups:["isopod","springtail"],kind:"text",options:[]},
 {key:"eyeDetails",label:"Eye characteristics",groups:["isopod","springtail"],kind:"text",options:[]},
 {key:"telsonDetails",label:"Telson characteristics",groups:["isopod"],kind:"text",options:[]},
 {key:"variation",label:"Age, sex and individual variation",groups:["isopod","springtail"],kind:"text",options:[]},
 {key:"diagnosticFeatures",label:"Diagnostic features and lookalikes",groups:["isopod","springtail"],kind:"text",options:[]}
] as const;
export type IdentificationKey = typeof identificationFields[number]["key"];
export type IdentificationValue = string | string[] | {min:number;max:number};
export type IdentificationEvidence = {scope:"species-level"|"morph-specific";sources:string[];notes:string};
export type IdentificationClaim = {status:"supported";value:IdentificationValue;evidence:IdentificationEvidence}|{status:"unsupported";reason:string;sources?:string[]};
export type IdentificationData = {version:1;claims:Partial<Record<IdentificationKey,IdentificationClaim>>};
export function applicableIdentificationFields(group:IdentificationGroup){
 return identificationFields.filter(f=>(f.groups as readonly string[]).includes(group));
}
function object(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v)}
function urls(v:unknown):v is string[]{return Array.isArray(v)&&v.length<=30&&v.every(x=>typeof x==="string"&&x.length<=2048&&(()=>{try{return ["http:","https:"].includes(new URL(x).protocol)}catch{return false}})())}
function nonempty(v:unknown,max:number):v is string{return typeof v==="string"&&v.trim().length>0&&v.length<=max}
export function validateIdentification(input:unknown,group:IdentificationGroup){
 const claims:IdentificationData["claims"]={};const warnings:string[]=[];
 if(!object(input)||input.version!==1||!object(input.claims))return {data:{version:1,claims} as IdentificationData,warnings:["Expected identification version 1 and a claims object."]};
 for(const [key,claim] of Object.entries(input.claims)){
  const field=applicableIdentificationFields(group).find(f=>f.key===key);
  if(!field||!object(claim)){warnings.push(key+": unknown or inapplicable field");continue}
  if(claim.status==="unsupported"&&nonempty(claim.reason,1500)&&(claim.sources===undefined||urls(claim.sources))){
   claims[field.key]={status:"unsupported",reason:claim.reason,...(claim.sources?{sources:claim.sources as string[]}:{})};continue;
  }
  const e=claim.evidence;const v=claim.value;const opts:readonly string[]=field.options;
  const valid=field.kind==="single"?typeof v==="string"&&opts.includes(v):field.kind==="multiple"?Array.isArray(v)&&v.length>0&&v.every(x=>typeof x==="string"&&opts.includes(x)):field.kind==="text"?nonempty(v,1500):object(v)&&typeof v.min==="number"&&typeof v.max==="number"&&Number.isFinite(v.min)&&Number.isFinite(v.max)&&v.min>0&&v.max>=v.min;
  if(claim.status!=="supported"||!valid||!object(e)||!["species-level","morph-specific"].includes(String(e.scope))||!urls(e.sources)||!e.sources.length||!nonempty(e.notes,1500)){warnings.push(key+": invalid value or missing claim evidence");continue}
  claims[field.key]={status:"supported",value:(Array.isArray(v)?[...new Set(v)]:v) as IdentificationValue,evidence:{scope:e.scope as IdentificationEvidence["scope"],sources:[...new Set(e.sources)],notes:e.notes}};
 }
 return {data:{version:1,claims} as IdentificationData,warnings};
}
/** Fill gaps only; unsupported claims never overwrite supported observations. */
export function mergeIdentification(current:IdentificationData|undefined,incoming:IdentificationData,replace=false):IdentificationData{
 const claims={...current?.claims};
 for(const key of Object.keys(incoming.claims) as IdentificationKey[]){
  const next=incoming.claims[key];const old=claims[key];if(!next)continue;
  if(!old||(old.status==="unsupported"&&next.status==="supported")||(replace&&next.status==="supported"))claims[key]=next;
 }
 return {version:1,claims};
}
