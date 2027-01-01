export const sharingKeys=["keeper_profile_public","wishlist_public","keeper_collection_public","keeper_progress_public","keeper_mastery_public"] as const;
export type SharingKey=typeof sharingKeys[number];
export type KeeperPrivacy=Record<SharingKey,boolean>;
export const privateKeeper=():KeeperPrivacy=>Object.fromEntries(sharingKeys.map(k=>[k,false])) as KeeperPrivacy;
export function parseKeeperPrivacy(value:unknown):KeeperPrivacy{
 const source=value&&typeof value==="object"?value as Record<string,unknown>:{};
 return Object.fromEntries(sharingKeys.map(k=>[k,source[k]===true])) as KeeperPrivacy;
}
export function validKeeperPrivacy(value:unknown):value is KeeperPrivacy{
 return !!value&&typeof value==="object"&&Object.keys(value).length===sharingKeys.length&&sharingKeys.every(k=>typeof (value as Record<string,unknown>)[k]==="boolean");
}
export const keeperPreviewKey=(id:string)=>"ps-preview-keeper-privacy:"+id;
export const validKeeperUsername=(name:string)=>/^[A-Za-z0-9_]{3,24}$/.test(name);
export type KeeperSpecies={id:string;name:string;slug:string;image:string|null;positionX:number;positionY:number;zoom:number};
export type KeeperProfile={username:string;wishlist:KeeperSpecies[]|null;collection:KeeperSpecies[]|null;mastery:KeeperSpecies[]|null;progress:{level:number;molt:number}|null};
/** Apply discovery and section consent to an owner's local visitor preview. */
export function keeperVisitorPreview(profile:KeeperProfile,prefs:KeeperPrivacy|undefined,shareable:boolean):KeeperProfile{
 const visible=shareable&&prefs?.keeper_profile_public===true;
 return {...profile,wishlist:visible&&prefs?.wishlist_public?profile.wishlist:null,collection:visible&&prefs?.keeper_collection_public?profile.collection:null,mastery:visible&&prefs?.keeper_mastery_public?profile.mastery:null,progress:visible&&prefs?.keeper_progress_public?profile.progress:null};
}
export type KeeperDirectoryRow={username:string;wishlist:boolean;collection:boolean;mastery:boolean;progress:boolean;wishlist_ids?:string[]|null;demo?:boolean};
export function earnedMasteryIds(keys:string[]){
 const families=new Map<string,Map<string,number>>();
 for(const key of keys){
  const m=/^milestone:(species_population|species_longevity|species_breeding):([^:]+):(\d+)$/.exec(key);if(!m)continue;
  let id:string;try{id=decodeURIComponent(m[2])}catch{continue}
  const f=families.get(id)||new Map<string,number>();f.set(m[1],Math.max(f.get(m[1])||0,Number(m[3])));families.set(id,f);
 }
 return [...families].filter(([,f])=>(f.get("species_population")||0)>=100&&(f.get("species_longevity")||0)>=365&&(f.get("species_breeding")||0)>=1).map(([id])=>id);
}
