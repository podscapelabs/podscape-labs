# Development handoff
Initial documentation checkpoint: 2026-12-25.
## Current state
Existing AGENTS.md, ARCHITECTURE.md, BRANCH_POLICY.md and RELEASE.md were verified on app-development. app-production is the approved release pointer per branch policy. The main branch is marketing only. This documentation branch is based on app-development; no application or database changes are intended.
Full source/schema audit, live deployment reconciliation and latest refinement completion status remain unverified. Do not assume a preview is production or a historical branch is current.
## Required checkpoint after every session
- Date, task, branch, base SHA and latest commit SHA.
- Completed changes and paths; unfinished work and next exact action.
- Tests run, results, failures and checks not run.
- Database/migration impact and approval status.
- Preview URL/deployment ID, production SHA/deployment ID and rollback reference when verified.
- Owner decisions, open questions and known regressions.
Commit the checkpoint with related work. Never include secrets or personal data. If interrupted, resume by checking Git state and reconciling this record with actual commits and deployment metadata.
