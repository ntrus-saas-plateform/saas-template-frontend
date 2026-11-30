# 07 — UX/UI and Accessibility Audit

## Navigation

- Workspace chrome from `EDGE_WORKSPACE_GROUPS` when confirmed vertical.
- Context banner (`EdgeContextModeBanner`) distinguishes Global vs Workspace.
- Customers labeled as commercial accounts (not tenants).
- Customers → `/edge/sales?section=accounts`; Sales pipeline → `/edge/sales?section=pipeline`; `isNavHrefActive` prevents dual-highlight.

## Design System (UX-02)

Workspace dashboard / pages reuse `ds-page`, `PageHeader`, `KpiCard`, `StatusBadge`, `DataTable`, `FilterBar`, shared states. No second design system introduced in this audit.

## States

- Loading / error / empty / forbidden components used on domain pages.
- Dashboard metrics use `metricDisplay` → **Unavailable** (not fabricated 0) on missing/error.

## Responsive / a11y

- Shell collapse and existing DS patterns relied upon.
- Formal WCAG certification **not** executed this audit.
- Material a11y blockers not confirmed in code pass; residual manual check recommended.
