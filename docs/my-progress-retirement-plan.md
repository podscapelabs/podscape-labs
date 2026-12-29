# My Progress compact album and reward retirement — review only

The preview uses the eight species milestones and sixteen keeper milestones, in compact inline panels. The only live data access is read-only; no award rules, balances, achievements, or production settings have been changed.

## Keep
- Species: first colony (evidence only), population 10/25/50/100, first recorded breeding day, keeping for 90/365 days.
- Keeper: first colony, five and ten colonies, 5/10/25/50 active Index profiles, collection population 100/500/1,000, first care and 7/30/90 distinct care days, first breeding, 50 Index views.
- Existing exact dynamic milestone rewards for these thresholds; legacy breeding_first, ledger_fifty_species, keeper_first_care and care_seven_days.
- Legacy keeper_first_enclosure / keeper_five_enclosures reward only where the corresponding dynamic active_colony_count reward was not also paid; when both were paid, retain the canonical dynamic reward.
- Non-achievement ranking EXP and other non-achievement ledger entries; account evidence, unlock history, enclosures, care events and source records.
- Higher previously earned tiers remain historical evidence for qualifying lower milestones, but their retired-tier EXP is excluded.

## Retire
- Genus/morph and overlapping collection chains, wishlist, customization/onboarding, hidden achievements, puzzle achievement rewards, vanity, level-for-level bonuses, excessive population/longevity/breeding/care thresholds and market valuation milestone definitions. Game activity and ranking payouts are independent.
- No reward for a new first-colony seal merely because the read-only preview identifies it.
- 89 static catalogue definitions reviewed; the 6 legacy keys above are eligible for retention. Generated genus keys are retired.
- Dynamic registry snapshot: 5,347 definitions, 817 selected thresholds (including archived species); 4,530 outside the new path; of 2,627 enabled definitions, 2,013 would be retired and 614 retained.
- Live ledger audit: 44 accounts matched their recorded ledger exactly, totaling 30,690 EXP. Proposed cleanup: 491 reward events, 16,155 EXP retired, 14,535 remaining across 44 affected members. Values are a point-in-time snapshot and must be recomputed at cutover.

## Keeping duration
- Preview measures the oldest qualifying active colony by its immutable original `created_at` (UTC calendar days), regardless of acquisition date. Previously earned longevity milestones remain historical evidence.
- Before release, review and test `my-progress-added-date-cutover.sql` to align the database read and award functions with preview behavior. No live schema/reward changes have been made. Reconcile only under the final approved reward allowlist, not before.

## Mastery integrity
- See review-only `my-progress-integrity-cutover.sql`. New population thresholds require 7 full days continuously above the threshold; each timer is server-owned and resets below the threshold, including archive/delete. Existing unlocked accomplishments are preserved; unverified population counts are shown but do not unlock new steps. Existing populations start timers at cutover, because the old database cannot prove historical continuous counts.
- New care days use server-recorded submission dates, and breeding requires a qualifying observation from an active colony added at least seven days earlier (not a breeding status toggle). Existing earned care/breeding unlocks remain evidence; unverified historic logs stay intact but cannot retroactively establish new rewards.
- Guard timestamps and identity on colony rows, restrict hold and activity evidence, and gate dynamic rewards at the server. Daily worker queues mature holds and longevity even without changes. The legacy award procedures and registry activation must be restricted under the final retirement migration too, before enabling awards; the SQL is a draft and requires database tests, including concurrent changes, direct API tampering, triggering, deduplication, and legacy call paths.
- The shared preview cannot persist verified timestamps or holds before cutover. It explicitly labels new gated steps as pending tracking; previously earned steps remain unlocked.

## Cutover requirements (not executed)
1. Verify the entire ledger against balances, recompute using current definitions and historical award/credit events; abort for any mismatch or a negative projected balance.
2. Pause new award generation during the reviewed migration; prevent obsolete legacy and dynamic rules from granting future unlocks or EXP, including cron registry activation and reward-credit backfills. Do not simply delete definitions: legacy award procedures have fallback reward values. Audit legacy award entry points, queue, ranking, notifications, home and rankings before enabling the new reward allowlist.
3. Preserve original immutable unlocks and events. The existing ledger has exp_delta >= 0; a migration must explicitly permit only signed retirement entries with source achievement-retirement, key achievement-retirement:v1:<original event_key>, and coin_delta=0. Insert a single negative adjustment for each actual retired award or associated credit. Use the unique (user_id,event_key) key; only apply newly inserted offsets to member_progress. Validate totals pre/post transaction and roll back on discrepancy. Never subtract the current catalogue's advertised amount instead of the amount actually paid.
4. Prevent future duplicate legacy / canonical colony reward aliases. Disable retired dynamic definitions and constrain future activation. Backfill permanent qualifying mastery evidence separately, with no duplicate EXP.
5. Confirm Home, ranking caches and Molt/level projections all use reconciled total_exp, and no more obsolete achievement notifications or awards are generated. Keep original award records available solely as historical evidence and rollback/audit data.
6. Run the migration and award-trigger tests on an isolated database before live execution. The shared live database was not modified in preview. No staging database is currently connected; signed-in visual review and database cutover validation remain open.
