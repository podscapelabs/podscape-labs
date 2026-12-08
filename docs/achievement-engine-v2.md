# The Great Molt — Achievement Engine 2.0

Design specification; not a deployed feature.

## Invariants
- Stable achievement keys, permanent unlock history, immutable reward ledger.
- Lifetime EXP never decreases. Prestige is derived from lifetime EXP and a versioned progression curve; no destructive resets.
- Unlimited Molt cycles, each with levels 1–50. Curve and migration mapping must be approved and tested before activation.
- Existing unlocks and legitimate EXP preserved. Reward increases credit only the difference from cumulative historical awards.
- Server-verified and keeper-reported achievements explicitly distinguished.

## Engine
Versioned milestone families define scope, metric, thresholds, rewards, evidence class and eligibility. Stable generated keys use immutable subject IDs, not names. Evaluate only affected families after relevant persisted changes; reconcile on demand and in bounded background batches. Use unique user/achievement unlock and event keys with atomic EXP updates. Paginate families and fetch details on expansion rather than loading thousands of tiles.

Scopes: global collection, organism group, genus, species profile, individual colony, account, game, portal. Individual-colony milestones should award account EXP only once per defined tier or use bounded rewards to avoid duplicate-colony farming.

Metrics: distinct profiles, reported population, colony longevity, documented breeding, care activity, wishlist acquisitions, supported market valuation, portal customization, calculator completion, verified game results. No client-supplied EXP or market prices. New species generate applicable milestones automatically.

## Valuation
Canonical CAD reference values from Market Insights, with display conversion independent of thresholds. Require adequate verified price coverage and freshness; omit unsupported estimates. Population is keeper-reported. Avoid encouraging overstocking or purchases; valuation badges should have bounded EXP and never affect verified competitive rankings. Historical unlocks survive price declines.

## Rarity and showcases
Calculate rarity asynchronously from eligible active members, suppress tiny cohorts, use nonoverlapping bands and versioned definitions. No private colony or financial data publicly exposed by default. Opt-in showcases and equipped earned titles.

## Repeatable EXP
Separate one-time unlocks from repeatable verified activities. Use daily/weekly caps, deduplication, and server-side eligibility. Avoid rewarding repetitive clicks or duplicate records.

## Rollout
1. Audit current branch and database schema, verify production baseline and all existing migrations.
2. Implement and test versioned milestone registry, scoped evaluation and paginated UI.
3. Add collection/colony metrics and valuation evidence.
4. Simulate level curves against anonymized EXP distribution; approve prestige mapping.
5. Add rarity, titles, showcases and repeatable reward budgets.
6. Dry-run reconciliation and credit migration; preview deployment and verify data preservation before production.
