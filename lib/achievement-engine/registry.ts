import { milestoneFamilies } from "./families";
import {milestoneTitle} from "./names";
import {familyCategories} from "./library";
import { expandMilestones } from "./milestones";

export type RegistrySubject = { id: string; kind: string; commonName?:string; scientificName?:string; morph?:string };
export function* registryBatches(subjects: Iterable<RegistrySubject>, batchSize = 250) {
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 1000) throw new Error("Invalid batch size");
  type Row = { achievement_key: string; family_key: string; subject_id: string; version: number; threshold: number; exp: number; evidence: string; search_text:string };
  let batch: Row[] = [];
  const labels=new Map<string,string>();
  function* rows() {
    for (const family of milestoneFamilies.filter(f => f.scope === "account")) yield* expandMilestones(family, "account");
    for (const subject of subjects) {
      if (subject.kind !== "species") continue;
      labels.set(subject.id,[subject.commonName,subject.scientificName? "("+subject.scientificName+")":"",subject.morph?"· "+subject.morph:""].filter(Boolean).join(" ")||subject.id);
      for (const family of milestoneFamilies.filter(f => f.scope === "species")) yield* expandMilestones(family, subject.id);
    }
  }
  for (const m of rows()) {
    batch.push({ achievement_key: m.key, family_key: m.family, subject_id: m.subjectId, version: m.version, threshold: m.threshold, exp: m.exp, evidence: m.evidence, search_text:[milestoneTitle(m,labels.get(m.subjectId)),familyCategories[m.family],m.evidence==="market-estimate"?"Based on qualifying market estimates.":m.evidence==="keeper-reported"?"Based on recorded keeper activity or colony information.":"Based on verified PodScape activity."].join(" ").normalize("NFKC").toLowerCase() });
    if (batch.length === batchSize) { yield batch; batch = []; }
  }
  if (batch.length) yield batch;
}
