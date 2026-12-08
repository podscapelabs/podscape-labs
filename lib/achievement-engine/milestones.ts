export type EvidenceClass = "keeper-reported" | "server-verified" | "market-estimate";
export type MilestoneTier = Readonly<{ threshold: number; exp: number }>;
export type MilestoneFamily = Readonly<{
  key: string;
  version: number;
  scope: "account" | "organism-group" | "genus" | "species" | "colony";
  metric: string;
  evidence: EvidenceClass;
  tiers: readonly MilestoneTier[];
}>;
export type Milestone = Readonly<{
  key: string;
  family: string;
  version: number;
  subjectId: string;
  threshold: number;
  exp: number;
  evidence: EvidenceClass;
}>;

export function expandMilestones(family: MilestoneFamily, subjectId: string): Milestone[] {
  if (!/^[a-z][a-z0-9_-]*$/.test(family.key) || !subjectId.trim() ||
      !Number.isSafeInteger(family.version) || family.version < 1) {
    throw new Error("Invalid milestone family or subject");
  }
  let previous = 0;
  return family.tiers.map(tier => {
    if (!Number.isSafeInteger(tier.threshold) || tier.threshold <= previous ||
        !Number.isSafeInteger(tier.exp) || tier.exp < 0) {
      throw new Error("Invalid milestone tier");
    }
    previous = tier.threshold;
    return {
      // Version changes do not silently create another reward for the same tier.
      key: ["milestone", family.key, encodeURIComponent(subjectId), tier.threshold].join(":"),
      family: family.key,
      version: family.version,
      subjectId,
      threshold: tier.threshold,
      exp: tier.exp,
      evidence: family.evidence,
    };
  });
}

export function eligibleMilestones(
  milestones: readonly Milestone[],
  observedValue: number | null,
  earnedKeys: ReadonlySet<string>,
): Milestone[] {
  if (observedValue === null || !Number.isFinite(observedValue) || observedValue < 0) return [];
  return milestones.filter(m => observedValue >= m.threshold && !earnedKeys.has(m.key));
}
