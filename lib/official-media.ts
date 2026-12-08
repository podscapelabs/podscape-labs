import "server-only";
import type {SpeciesRecord} from "@/data/species";
import type {ProductRecord} from "@/data/products";

export type OfficialPhoto = {url:string; label:string; speciesId:string|null; positionX:number; positionY:number; zoom:number};
export function isOfficialUpload(image:string|null):boolean {
 if(!image)return false;
 const file=/^([a-zA-Z0-9-]+)-[0-9]+\.(jpg|png|webp)$/;
 if(image.startsWith("/assets/photos/species-records/")||image.startsWith("/assets/photos/products/"))return file.test(image.split("/").pop()||"")&&image.split("/").length===5;
 try {
  const url=new URL(image), origin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||"");
  const match=url.pathname.match(/^\/storage\/v1\/object\/public\/(species-photos|product-photos)\/([a-zA-Z0-9-]+)\/([^/]+)$/);
  return url.origin===origin.origin&&!!match&&file.exec(match[3])?.[1]===match[2];
 } catch{return false;}
}
export function officialPhotoLibrary(species:SpeciesRecord[],products:ProductRecord[]):OfficialPhoto[]{
 const photos=new Map<string,OfficialPhoto>();
 for(const s of species)if(s.image&&isOfficialUpload(s.image))photos.set(s.image,{url:s.image,label:s.commonName||s.scientificName||s.id,speciesId:s.id,positionX:s.imagePositionX,positionY:s.imagePositionY,zoom:s.imageZoom});
 for(const p of products)if(p.image&&isOfficialUpload(p.image)&&!photos.has(p.image))photos.set(p.image,{url:p.image,label:p.title,speciesId:p.speciesRecordId||null,positionX:p.imagePositionX,positionY:p.imagePositionY,zoom:p.imageZoom});
 return [...photos.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
