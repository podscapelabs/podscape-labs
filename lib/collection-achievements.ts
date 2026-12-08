import {achievementCatalog,type AchievementDefinition} from "@/data/achievement-catalog";
import type {SpeciesRecord} from "@/data/species";

export const GENUS_COLLECTION_SCALE=[[1,15,"First Profile"],[3,25,"Explorer"],[5,40,"Keeper"],[10,75,"Specialist"],[20,125,"Curator"]] as const;
/** Show attainable genus milestones and retain previously earned milestones. */
export function collectionAchievementCatalog(records:Pick<SpeciesRecord,"kind"|"genus"|"scientificName"|"morph"|"id">[], earnedKeys:ReadonlySet<string>=new Set()):AchievementDefinition[]{
 const existing=new Set(achievementCatalog.map(badge=>badge.key));
 const genera=[...new Set(records.filter(record=>record.kind==="species").map(record=>record.genus.trim().toLowerCase()).filter(genus=>/^[a-z]+$/.test(genus)))].sort();
 for(const key of earnedKeys){const match=/^collection_([a-z]+)_(1|3|5|10|20)$/.exec(key);if(match&&!existing.has(key)&&!genera.includes(match[1]))genera.push(match[1]);}
 genera.sort();
 const identities=new Map<string,Set<string>>();
 for(const record of records){if(record.kind!=="species")continue;const genus=record.genus.trim().toLowerCase();const set=identities.get(genus)||new Set<string>();set.add((record.scientificName?.trim().toLowerCase()||record.id)+":"+(record.morph||"").trim().toLowerCase());identities.set(genus,set);}
 const generated=genera.flatMap(genus=>GENUS_COLLECTION_SCALE.flatMap(([count,exp,title])=>{
  const key="collection_"+genus+"_"+count;
  if(existing.has(key)||((identities.get(genus)?.size||0)<count&&!earnedKeys.has(key)))return[];
  const label=genus[0].toUpperCase()+genus.slice(1);
  return[{key,title:label+" "+title,description:"Collect "+count+" different "+label+" profiles.",exp,icon:"❧",href:"/ledger",status:"available" as const}];
 }));
 return [...achievementCatalog.filter(badge=>{
  const match=/^collection_([a-z]+)_(1|3|5|10|20)$/.exec(badge.key);
  if(!match||!["cubaris","armadillidium","porcellio"].includes(match[1]))return true;
  return earnedKeys.has(badge.key)||(identities.get(match[1])?.size||0)>=Number(match[2]);
 }),...generated];
}
