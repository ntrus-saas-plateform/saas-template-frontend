# 07 — UX / UI and Accessibility Report

## Design system

Reuses UX-02 primitives: `PageHeader`, `Card`, `KpiCard`, `StatusBadge`, `Button`, `NumberValue`, `EdgeLoadingState` / `EdgeErrorState`, `ds-page` / `ds-section` tokens.

No parallel visual language. No decorative chart filler.

## Layout

- Desktop: multi-column KPI grids (2–4), dual cards for provisioning/backends and ops/attention.
- Tablet: grids reflow via Tailwind breakpoints.
- Mobile: stacked sections; header actions wrap; critical Refresh / Work Hub remain reachable.

## Interactions

- Refresh invalidates all ecosystem queries.
- Metric tiles link only when `availability === "available"`.
- Alert rows are full links with severity text (not color-only).
- Command nav buttons from permission-filtered registry.

## Accessibility practices applied

| Practice | Status |
|----------|--------|
| Semantic headings / sections | Yes |
| Status text alongside tone badges | Yes |
| Keyboard-focusable links/buttons | Design-system controls |
| Loading / error announcements via states | Partial (visible text) |
| Formal WCAG 2.2 AA certificate | **Not claimed** |

## Charts

None on landing — intentional until authoritative series + a11y chart pattern exist.
