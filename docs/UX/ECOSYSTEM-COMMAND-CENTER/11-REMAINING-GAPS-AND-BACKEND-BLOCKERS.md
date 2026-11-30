# 11 — Remaining Gaps and Backend Blockers

## Remaining gaps (non-P0)

| ID | Gap | Severity | Owner | Notes |
|----|-----|----------|-------|-------|
| ECO-G01 | Dedicated cross-domain **Recent Ecosystem Activity** feed | P3 | Platform events / Activity Center | Avoid raw security events as faux activity |
| ECO-G02 | Vertical status histogram capped at 20 pages × 100 | P3 | Verticals API | Prefer server-side status aggregates |
| ECO-G03 | No Global Console time-series charts | P3 | Domain analytics owners | Only add with authoritative series + a11y |
| ECO-G04 | Formal WCAG 2.2 AA certificate | P3 | UX QA | Practices applied; no external audit |
| ECO-G05 | Live dual-cred E2E for `/edge` ecosystem | P3 | QA | Unit/component covered; live E2E needs `EDGE_E2E_AUTH` |
| ECO-G06 | Single ecosystem BFF with freshness provenance per domain | P2 | Edge platform | Optional; current FE composition is intentional |

## Backend blockers

| Blocker | Impact | Status |
|---------|--------|--------|
| No dedicated ecosystem overview aggregation service | FE parallel composition | **Accepted architecture** — not a critical defect |
| P11 snapshots may be UNAVAILABLE | Revenue amounts not shown | Honest — by design |
| Server-side vertical status distribution | Client scan / disclosure | Soft gap |

## Non-blockers clarified

- Missing monolithic ecosystem endpoint ≠ incomplete command center.
- Work Hub remains system of record for workflow execution (UX-05).
- Financial mutation remains P5/P6 — Ecosystem is read oversight only.
