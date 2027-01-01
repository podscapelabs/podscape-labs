import "server-only";
import {getSpeciesRecords} from "@/lib/species-store";
import {getApprovedSpeciesThumbnails} from "@/lib/member-photo-gallery";
import {speciesDisplayName} from "@/data/species";
import {keeperPrestige} from "@/lib/achievement-engine/prestige";
import type {KeeperProfile, KeeperSpecies, KeeperDirectoryRow} from "@/lib/keeper-profile";
import {validKeeperUsername} from "@/lib/keeper-profile";
export async function keeperSpecies(){
 const records=(await getSpeciesRecords()).filter(r=>r.kind==="species"&&r.status==="published"&&!r.archivedAt);
 const thumbs=await getApprovedSpeciesThumbnails(records.filter(r=>!r.image).map(r=>r.id)).catch(()=>({} as Record<string,string>));
 return records.map(r=>({id:r.id,name:speciesDisplayName(r),slug:r.slug,image:r.image||thumbs[r.id]||null,positionX:r.image? r.imagePositionX:50,positionY:r.image?r.imagePositionY:50,zoom:r.image?r.imageZoom:1})).sort((a,b)=>a.name.localeCompare(b.name));
}
export function projectKeeperProfile(raw:Record<string,unknown>,species:KeeperSpecies[]):KeeperProfile{
 const match=(value:unknown)=>Array.isArray(value)?species.filter(r=>value.includes(r.id)):null;
 const exp=typeof raw.exp==="number"||typeof raw.exp==="string"?Number(raw.exp):NaN;
 const progress=Number.isFinite(exp)&&exp>=0?keeperPrestige(exp):null;
 return {username:typeof raw.username==="string"&&validKeeperUsername(raw.username)?raw.username:"Keeper",wishlist:match(raw.wishlist),collection:match(raw.collection),mastery:match(raw.mastery),progress:progress?{level:progress.level,molt:progress.molt}:null};
}
export const demoKeepers:KeeperDirectoryRow[]=[
 {username:"CanopyKeeper",wishlist:true,collection:true,mastery:true,progress:true,demo:true},
 {username:"MossAndMolts",wishlist:true,collection:false,mastery:false,progress:true,demo:true},
 {username:"LittleLeafLab",wishlist:false,collection:true,mastery:true,progress:false,demo:true}
];
export function demoKeeperProfile(name:string,species:KeeperSpecies[]):KeeperProfile|null{
 const i=demoKeepers.findIndex(row=>row.username.toLowerCase()===name.toLowerCase());if(i<0)return null;
 const row=demoKeepers[i], art=species.filter(s=>s.image);
 return {username:row.username,wishlist:row.wishlist?art.slice(i*3+4,i*3+8):null,collection:row.collection?art.slice(i*3,i*3+6):null,mastery:row.mastery?art.slice(i*3,i*3+2):null,progress:row.progress?{level:12+i*4,molt:0}:null};
}
