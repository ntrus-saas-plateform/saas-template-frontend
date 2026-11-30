# Migration report

## Completed in UX-02

- Semantic token expansion + `--bg-canvas` / `--border-subtle` aliases (P0/P1 shell bugs).
- Theme `applyTheme` writes elevated surfaces, operational status tokens, dark elevations.
- Shared Empty/Error consolidation (Edge → shell primitives).
- StatusBadge integrated into Workspace Switcher.
- Workspace overview → PageHeader + KeyValueList + StatusBadge.
- Portfolio snapshot → type-overline + tabular stats + `ds-section`.
- Design System lab route + Help entry.
- Formatters + status resolver with unit tests.

## Continued wave (post UX-02.1)

- Tenant registry → `DataTable` + `DomainStatusBadge`.
- Tenant detail / governance queues → shared `badgeToneFromStatus` / `DomainStatusBadge`.
- Platform Operations `statusTone` → `badgeToneFromStatus`.
- Workspace administration → `PageHeader` + `DataTable`.
- Workspace configuration → `PageHeader` + `KeyValueList` + typed summary.
- Design System lab linked in Global nav (Platform Governance) + Help menu.

## Progressive (not fully migrated)

- Billing / commercial / sales / provisioning dense tables — still local markup; CSS tokens already; migrate to `DataTable`/`FilterBar` incrementally.
- Chart wrappers deferred — no chart dependency justified beyond existing usage.
- Date range / multi-select enterprise filters — use existing `date-field` / `select` until product needs expand.

## Deprecations

- Duplicate Edge empty markup removed in favor of `EmptyState`.
- Prefer `StatusBadge` over ad-hoc colored pills for operational state.
