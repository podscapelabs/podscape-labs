# Design system
Owner requirements (verify against current implementation before edits).
- Your hobby. Your space. Mobile-first, compact portal shells with consistent hero/search and minimal redundant headers.
- Preserve customizable widget layouts, sizes and navigation; do not reset saved preferences. Reuse PortalWidgetWorkspace, WidgetGrid, VisualWidgetGallery and workspace-widget-policy (see ARCHITECTURE.md).
- Keep preview and actual widget layouts consistent; avoid clipping, duplicate shortcuts, unnecessary scrolling and loading flashes.
- Preserve theme parity (Light, Dark, Woodland, Ember, Lilac are historical owner choices; verify current registry).
- Use canonical Index species photos where applicable; preserve aspect/cropping and existing media fallbacks.
- Validate mobile/PWA and desktop navigation, widget editing, themes, and account sync before release.
Exact component paths and current tokens require source audit.
