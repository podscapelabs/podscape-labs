import "server-only";
import type {ProductRecord} from "@/data/products";
import {isSpeciesRecordActive,type SpeciesRecord} from "@/data/species";

import {isOfficialUpload} from "@/lib/official-media";
function isOfficialSpeciesImage(s:SpeciesRecord):boolean {
 const image=s.image||"",id=s.id.replace(/[^a-zA-Z0-9-]/g,"");
 if(!id||!isOfficialUpload(image))return false;
 const filename=new RegExp("^"+id+"-[0-9]+\\.(jpg|png|webp)$");
 if(image.startsWith("/assets/photos/species-records/"))return filename.test(image.split("/").pop()||"");
 try{const url=new URL(image);return url.pathname.startsWith("/storage/v1/object/public/species-photos/"+id+"/")&&filename.test(url.pathname.split("/").pop()||"");}catch{return false;}
}
export function approvedReferenceImage(s:SpeciesRecord):string|null {
 return s.kind==="species"&&s.status==="published"&&isSpeciesRecordActive(s)&&s.image&&(s.approvedShopReferenceImage===s.image||isOfficialSpeciesImage(s))?s.image:null;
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
