import "server-only";
import type {ProductRecord} from "@/data/products";
import {isSpeciesRecordActive,type SpeciesRecord} from "@/data/species";

// Owner studio uploads are stored separately from member gallery photographs.
function isOwnerStudioImage(s:SpeciesRecord):boolean {
 const id=s.id.replace(/[^a-zA-Z0-9-]/g,"");
 const image=s.image||"";
 if(!id)return false;
 const filename=new RegExp("^"+id+"-[0-9]+\\.(jpg|png|webp)$");
 if(image.startsWith("/assets/photos/species-records/"))return filename.test(image.slice("/assets/photos/species-records/".length));
 try{const url=new URL(image);const origin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||"");const prefix="/storage/v1/object/public/species-photos/"+id+"/";return url.origin===origin.origin&&url.pathname.startsWith(prefix)&&filename.test(url.pathname.slice(prefix.length));}catch{return false;}
}
export function approvedReferenceImage(s:SpeciesRecord):string|null {
 return s.kind==="species"&&s.status==="published"&&isSpeciesRecordActive(s)&&s.image&&(s.approvedShopReferenceImage===s.image||isOwnerStudioImage(s))?s.image:null;
}
export function withProductReferenceImages(products:ProductRecord[],species:SpeciesRecord[]):ProductRecord[]{
 const records=new Map(species.filter(s=>s.kind==="species"&&s.status==="published"&&isSpeciesRecordActive(s)).map(s=>[s.id,s]));

 return products.map(p=>{
  if(p.image||p.category!=="Isopods & Springtails"||!p.speciesRecordId)return p;
  const s=records.get(p.speciesRecordId);
  if(!s?.image||approvedReferenceImage(s)!==s.image)return p;
  return {...p,image:s.image,imageAlt:"Index reference photograph — "+(s.imageAlt||p.title),imagePositionX:s.imagePositionX,imagePositionY:s.imagePositionY,imageZoom:s.imageZoom};
 });
}
