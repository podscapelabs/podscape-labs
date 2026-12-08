import { milestoneFamilies } from "./families";
import { expandMilestones } from "./milestones";

export type RegistrySubject = { id: string; kind: string };
export function* registryBatches(subjects: Iterable<RegistrySubject>, batchSize = 250) {
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 1000) throw new Error("Invalid batch size");
  type Row = { achievement_key: string; family_key: string; subject_id: string; version: number; threshold: number; exp: number; evidence: string };
  let batch: Row[] = [];
  function* rows() {
    for (const family of milestoneFamilies.filter(f => f.scope === "account")) yield* expandMilestones(family, "account");
    for (const subject of subjects) {
      if (subject.kind !== "species") continue;
      for (const family of milestoneFamilies.filter(f => f.scope === "species")) yield* expandMilestones(family, subject.id);
    }
  }
  for (const m of rows()) {
    batch.push({ achievement_key: m.key, family_key: m.family, subject_id: m.subjectId, version: m.version, threshold: m.threshold, exp: m.exp, evidence: m.evidence });
    if (batch.length === batchSize) { yield batch; batch = []; }
  }
  if (batch.length) yield batch;
}
