import type { MilestoneFamily, MilestoneTier } from "./milestones";

const tiers = (thresholds: readonly number[]): MilestoneTier[] =>
  thresholds.map(threshold => ({ threshold, exp: 0 }));

// Rewards remain zero until the economy is simulated and approved.
export const milestoneFamilies: readonly MilestoneFamily[] = [
  { key: "collection_population", version: 1, scope: "account", metric: "population", evidence: "keeper-reported", tiers: tiers([100,250,500,1000,2500,5000,10000,25000,50000,100000,250000,500000,1000000]) },
  { key: "species_population", version: 1, scope: "species", metric: "population", evidence: "keeper-reported", tiers: tiers([10,25,50,100,250,500,1000,2500,5000,10000,25000,50000,100000]) },
  { key: "species_longevity", version: 1, scope: "species", metric: "longest_active_colony_days", evidence: "keeper-reported", tiers: tiers([30,90,180,365,730,1095,1825,3650]) },
  { key: "species_breeding", version: 1, scope: "species", metric: "breeding_days", evidence: "keeper-reported", tiers: tiers([1,5,10,25,50,100,250,500,1000]) },
  { key: "collection_value_cad_cents", version: 1, scope: "account", metric: "supported_value_cad_cents", evidence: "market-estimate", tiers: tiers([10000,25000,50000,100000,250000,500000,1000000,2500000,5000000,10000000]) },
  { key: "species_value_cad_cents", version: 1, scope: "species", metric: "supported_value_cad_cents", evidence: "market-estimate", tiers: tiers([5000,10000,25000,50000,100000,250000,500000,1000000]) },
  { key: "species_colony_value_cad_cents", version: 1, scope: "species", metric: "highest_supported_colony_value_cad_cents", evidence: "market-estimate", tiers: tiers([5000,10000,25000,50000,100000,250000,500000,1000000]) },
  { key: "care_days", version: 1, scope: "account", metric: "distinct_care_days", evidence: "server-verified", tiers: tiers([10,30,90,180,365,730,1000,2000,3650,5000,7500,10000]) },
  { key: "active_colony_count", version: 1, scope: "account", metric: "active_colonies", evidence: "keeper-reported", tiers: tiers([1,5,10,25,50,100,200,350,500,750,1000]) },
  { key: "active_species_diversity", version: 1, scope: "account", metric: "distinct_active_profiles", evidence: "keeper-reported", tiers: tiers([1,5,10,25,50,100,200,350,500,750,1000]) },
];
