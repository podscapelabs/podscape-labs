import "server-only";
import type {ProductRecord} from "@/data/products";
import {isSpeciesRecordActive,type SpeciesRecord} from "@/data/species";

// Approval binds the exact image URL to the exact Index record.
// Only owner-reviewed, commercially reusable PodScape photographs belong here.
export function approvedReferenceImage(s:SpeciesRecord):string|null {
 return s.kind==="species"&&s.status==="published"&&isSpeciesRecordActive(s)&&s.image&&s.approvedShopReferenceImage===s.image?s.image:null;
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
