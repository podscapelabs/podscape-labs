export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export type RarityResult = { rarity: Rarity; percentage: number } | null;

// Suppress small cohorts and very small unlock counts to avoid exposing individuals.
export function classifyRarity(eligible: number, unlocked: number): RarityResult {
  if (!Number.isSafeInteger(eligible) || !Number.isSafeInteger(unlocked) ||
      eligible < 100 || unlocked < 5 || unlocked > eligible) return null;
  const p = unlocked / eligible * 100;
  const rarity: Rarity = p >= 50 ? "common" : p >= 25 ? "uncommon" :
    p >= 10 ? "rare" : p >= 2 ? "epic" : p >= 0.1 ? "legendary" : "mythic";
  return { rarity, percentage: Math.round(p * 100) / 100 };
}

export function pageLimit(requested: number): number {
  return Number.isSafeInteger(requested) ? Math.max(1, Math.min(100, requested)) : 24;
}
