# Changelog

## 0.2.1 — 2026-12-30

### Changed

- Renamed the package, GitHub repository, Cordis entry and browser loader to `dsh-session-output-display` (previously `session-output-display`). Old GitHub links redirect to the new repository.
- Updated README, install commands, English summary and package metadata for the new name.
- Kept the `session-output-display:` localStorage namespace (plus existing `dsh-deliverables-dock:` fallbacks) so saved layout, type filter, seen state and legacy keys survive the rename.
- The existing v0.2.0 tag/release and tarball remain available; v0.2.1 is the first release under the new name.

## 0.2.0 — 2026-12-30

### Added

- A settings view in the tray for filtering deliverables by 13 file kinds, with per-kind counts for the current session.
- Default-collapsed pill for fresh installs, plus an unread badge that turns red while visible deliverables have not been viewed since the last expansion.
- Seen state is revision-aware: re-producing the same path in a later Turn counts as a new, unread deliverable while the list still shows the path only once.
- Cross-window/tab synchronization for layout, type filter and seen state through `localStorage` storage events.
- Pure-logic regression tests in `test/client.test.mjs` (classification, filtering, revision unread state, v1 migration, caps, corrupt storage, layout preferences).

### Changed

- Seen records move to `session-output-display:seen-v2` (`marks` by path, capped at 200 files per session and 64 sessions); the earlier `seen-v1` shape is read and migrated on the next expansion.
- DSH compatibility range widened to `>=0.3.0-rc.5 <0.5.0-0`; verified active on DSH 0.4.0-rc.2.
- The tray now exits the settings view with Escape and its pill tooltip/accessible label mention unread and hidden-type counts.
- README wording and documentation of storage keys, limitations, tests and the DSH version range.

## 0.1.0 — 2026-12-24

Initial public release: session-scoped tracked deliverables tray with native open and context-menu actions, history backfill, draggable/resizable layout, scrollable list, theme tokens and legacy layout-key migration.
