# 13 — UX / UI and Accessibility Report

## Shell & design system

- Reuses UX-01 Edge Shell and UX-02 primitives (`KpiCard`, `StatusBadge`, `Button`, `Card`, `NumberValue`, Edge states).
- No ERP shell imports.
- `EdgeContextModeBanner` clarifies global vs workspace chrome.
- Studio groups: Supervision | Catalog | Markets/ICP | Packages/Plans | Research.

## Interaction quality

| Interaction | Status |
|-------------|--------|
| Refresh all domain queries | Functional |
| Permission-aware sections | Functional |
| Loading / error / empty / Unavailable | Functional |
| Handoff links to owning domains | Functional |
| Decorative mutation buttons on supervision | None |

## Accessibility

Engineering target WCAG 2.2 AA: semantic sections, link labels, focusable controls. **No formal certification claimed.**

## Responsive

Grid KPI layouts (`sm`/`lg` breakpoints) on supervision; studio retains existing EdgeStudioShell patterns.
