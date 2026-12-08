import {legacyCategory,type LibraryEntry} from "./library";
import {matchesLibraryEntry,type LibraryFilter} from "./library-query";
import type {AchievementDefinition} from "@/data/achievement-catalog";
export function legacyLibraryRows(catalog:readonly AchievementDefinition[],earned:ReadonlyMap<string,string>,rewards:ReadonlyMap<string,number>,rarities:ReadonlyMap<string,{rarity:string;percentage:number}>,filter:LibraryFilter):LibraryEntry[]{
 const rows:LibraryEntry[]=catalog.filter(a=>a.status==="available"||earned.has(a.key)).map(a=>({
 key:a.key,title:a.title,description:a.description,category:legacyCategory(a.key),family:null,subjectId:null,exp:rewards.get(a.key)??a.exp,
 unlockedAt:earned.get(a.key)??(a.key==="ledger_five_species"?earned.get("field_observer"):undefined)??null,
 rarity:rarities.get(a.key)?.rarity??null,percentage:rarities.get(a.key)?.percentage??null,hidden:!!a.hidden
 }));
 const known=new Set(rows.map(r=>r.key));
 for(const [key,date] of earned){if(known.has(key)||key==="field_observer")continue;rows.push({key,title:"Legacy achievement · "+key.replace(/_/g," "),description:"Previously earned achievement retained in your history.",category:"Secrets & Legacy",family:null,subjectId:null,exp:rewards.get(key)??0,unlockedAt:date,rarity:rarities.get(key)?.rarity??null,percentage:rarities.get(key)?.percentage??null,hidden:false})}
 return rows.filter(r=>(!filter.after||r.key>filter.after)&&matchesLibraryEntry(r,filter)).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
}
