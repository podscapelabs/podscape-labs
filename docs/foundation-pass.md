# Foundation pass

## Implemented in this batch
Account-scoped shortcut keys (legacy shared-device choices are not copied into private accounts), inline note/population discard protection and in-flight mutation locks, same-tab cart updates and quantity selection, shared visibility-aware rotation, media fallbacks and empty/error components, offline indicator and release command. Existing account-scoped layouts remain unchanged.

## Release gate
Run pnpm check:release, then verify each portal at 320, 390, 430 and desktop widths across the five themes. Verify shared-device account switching, shortcut and widget persistence, small/medium/large previews, archived-bin read-only behavior, modal focus and scroll, offline messaging, and care/save/undo. Confirm a fresh preview deployment before production. Do not use checkout tests involving real payments; checkout is not connected.

## Follow-up
Cloud preference syncing requires an audit of existing preference endpoints and safe migration/conflict handling. Device-local care schedules must not be silently overwritten. Broader media/state adoption, version notification, guide/card/vendor/ranking inline previews, real-device PWA tests and portal-specific default layout review remain follow-up work. Do not claim completion until tested.
