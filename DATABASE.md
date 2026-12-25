# Database and data safety
Supabase is the application backend. This is a safety policy, not a verified schema inventory.
- Inspect current migrations, schema, RLS policies, grants and server/client access paths before changing data contracts.
- Preserve account isolation; never allow demo data to affect real collections, rankings, market observations or achievements.
- Never expose secrets, service-role credentials, user records or private operational details in this public repository.
- Review migrations separately before execution; never run db:setup, db:migrate or db:seed casually against production.
- Use authorized staging for account-isolation tests (package.json exposes test:account-isolation:staging).
- Verify schema compatibility and rollback/recovery plan before release.
Pending: read-only schema inventory and verified table/relationship map; do not infer table names.
