import type { Milestone } from "./milestones";

const labels: Record<string,string> = {
 collection_population:"Collection Population",
 species_population:"Population Mastery",
 species_longevity:"Colony Longevity",
 species_breeding:"Breeding Dedication",
 collection_value_cad_cents:"Collection Value",
 species_value_cad_cents:"Species Value",
 species_colony_value_cad_cents:"Single Colony Value",
 care_days:"Care Dedication",
 active_colony_count:"Active Colony Mastery",
 active_species_diversity:"Active Collection Diversity",
};
const number = new Intl.NumberFormat("en-CA");
export function milestoneTitle(m: Milestone, subjectLabel?: string): string {
 const label=labels[m.family];
 if (!label) throw new Error("Missing achievement family label: "+m.family);
 const subject=m.subjectId==="account"?"":subjectLabel?.trim();
 if (m.subjectId!=="account"&&!subject) throw new Error("Missing achievement subject label");
 const threshold=m.family.endsWith("_cad_cents")?"CAD $"+number.format(m.threshold/100):
 number.format(m.threshold)+(m.family==="care_days"||m.family==="species_longevity"||m.family==="species_breeding"?" days":"");
 return [subject,label,threshold].filter(Boolean).join(" · ");
}
export function normalizeAchievementTitle(title:string):string {
 return title.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
}
export function auditAchievementTitles(entries:Iterable<{key:string;title:string}>):string[] {
 const keys=new Set<string>(),titles=new Map<string,string>(),issues:string[]=[];
 for(const e of entries){
  if(keys.has(e.key))issues.push("Duplicate key: "+e.key);
  keys.add(e.key);
  const n=normalizeAchievementTitle(e.title),previous=titles.get(n);
  if(!n)issues.push("Empty title: "+e.key);
  else if(previous&&previous!==e.key)issues.push("Title collision: "+previous+" / "+e.key);
  else titles.set(n,e.key);
 }
 return issues;
}
