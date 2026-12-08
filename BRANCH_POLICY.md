# Branch policy
- main: marketing website only.
- app-development: canonical application source.
- app-production: approved application release pointer; create/update only after validation.
- Temporary branches start from current app-development and merge back after review. Do not blindly merge historical divergent branches or delete them before reconciliation. Record release SHA and rollback deployment ID.
