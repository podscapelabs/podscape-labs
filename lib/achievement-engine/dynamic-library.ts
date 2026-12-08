import {familyCategories,type LibraryEntry} from "./library";
import {milestoneTitle} from "./names";
import type {EvidenceClass} from "./milestones";
import {matchesLibraryEntry,type LibraryFilter} from "./library-query";
export type DynamicLibraryRow={achievement_key:string;family_key:string;subject_id:string;threshold:number|string;exp:number;version:number;evidence:EvidenceClass;enabled:boolean;unlocked_at:string|null;rarity:string|null;percentage:number|string|null};
export function dynamicLibraryRows(rows:readonly DynamicLibraryRow[],subjectLabels:ReadonlyMap<string,string>,filter:LibraryFilter):LibraryEntry[]{
 return rows.flatMap(row=>{
 if(!row.enabled&&!row.unlocked_at)return [];
 const category=familyCategories[row.family_key];
 if(!category)return [];
 const threshold=Number(row.threshold);
 if(!Number.isSafeInteger(threshold)||threshold<=0)return [];
 const subject=subjectLabels.get(row.subject_id);
 if(row.subject_id!=="account"&&!subject&&!row.unlocked_at)return [];
 const title=milestoneTitle({key:row.achievement_key,family:row.family_key,subjectId:row.subject_id,threshold,exp:row.exp,version:row.version,evidence:row.evidence},subject??"Retired species ("+row.subject_id+")");
 const entry:LibraryEntry={key:row.achievement_key,title,description:row.evidence==="market-estimate"?"Based on qualifying market estimates.":row.evidence==="keeper-reported"?"Based on recorded keeper activity or colony information.":"Based on verified PodScape activity.",category,family:row.family_key,subjectId:row.subject_id,exp:row.exp,unlockedAt:row.unlocked_at,rarity:row.rarity,percentage:row.percentage===null?null:Number(row.percentage),hidden:false};
 return (!filter.after||entry.key>filter.after)&&matchesLibraryEntry(entry,filter)?[entry]:[];
 }).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
}
