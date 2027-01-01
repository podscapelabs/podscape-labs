# Keeper profile release gate

## Scope
Discoverable member profiles, username search (including @ prefix), public wishlist discovery, optional species collection, keeper level/Molt and completed mastery seals. No messaging, wish fulfillment, bin locations, quantities, notes, contact information, EXP history, or unauthenticated browsing. Profile ownership and each shared section are separately controlled; master visibility must be on. Sample preview keepers are fictional, and preview preferences stay on the device.

## Shared Supabase audit (read-only)
The existing PodScape database has owner-only SELECT and UPDATE policies on customer_profiles, with matching ownership checks. At audit time all five sharing flags and the public profile/wishlist RPCs were absent, as was read_mastery_verified_progress. Four legacy profile names did not meet the public username format. No flags, tables, awards, or member history were changed.

## Approved cutover prerequisites
1. Reconcile this branch with app-development and the exact approved production release commit. Finalize and test My Progress reward retirement and integrity cutover first. Keeper mastery depends on read_mastery_verified_progress; do not generate fictional historical seven-day holds.
2. Run keeper-profile-privacy-cutover.sql in a **separate disposable staging database** with representative schemas/data. It supersedes wishlist-privacy-cutover.sql. All flags default false, and none are backfilled from any existing wishlist or ranking consent.
3. Use two approved, verified test accounts A/B on staging (and an anonymous client). Confirm:
   - A's profile is private by default: not listed, username route and old UUID wishlist route fail closed; B cannot directly read/update A's customer_profiles row.
   - A enables profile discovery only: username is listed but no optional information appears. B's own preferences remain unchanged.
   - Toggle each shareable section separately. Verify only its chosen catalogue IDs or level/Molt appear. No private bin IDs, quantities, locations, notes, emails, UUIDs or EXP history reach the browser.
   - Clear one flag, then clear the master flag: fresh username and UUID wishlist requests fail closed immediately; stored optional flags are retained. Re-enable master and verify only previously selected sections are visible.
   - An invalid legacy username cannot enable discovery. Rename it using account settings; test case-insensitive duplicate rejection and mixed-case links.
   - Directory search by username and @username, wishlist-only filter, paging 24 rows plus lookahead, empty state, and more than 12 shared species.
   - Confirm completed golden seals match My Progress for both retained historical unlocks and verified newly qualified milestones (all 4 population thresholds, 7 consecutive days, 365 days from original added date, breeding observation). An unverified population edit or breeding status toggle alone must not qualify. Confirm no extra EXP is granted by reading a profile.
   - Anonymous and authenticated roles cannot execute service-only RPCs; service-role calls honor opt-in flags, and RLS still prevents direct cross-account reads/writes.
   - Check all five themes and narrow mobile/desktop layouts, profile links, privacy switches, search, and revocation after refresh.
4. Review migration and explicit owner approval before executing against shared Supabase, then deploy the exact approved app commit to production. Do not deploy production or run SQL as part of preview testing.

## Rollback
If a release fails, roll back application deployment, disable discoverability for all accounts **only with explicit approval**, or temporarily close affected reads at the service layer. Do not drop columns, reset preferences, or delete historical records as a routine rollback. Preserve member opt-ins and review restoration before reopening.
