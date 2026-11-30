# 10 — Remaining Gaps and Backend Blockers

| Priority | Gap | Owner | Next action |
|----------|-----|-------|-------------|
| P2 | Live dual-workspace credentials in CI | FE QA / CI | Specs + `EDGE_E2E_VERTICAL_B` soft-switch shipped; needs `EDGE_E2E_AUTH` |
| P3 | Formal on-call escalation membership engine | P9 | Team queue uses `assigned_team`; on-call remains Ops domain |
| P3 | Formal a11y certificate | UX | Practices + aria-pressed / regions applied; external audit |
| P3 | Repo-wide lint debt | Eng | Separate cleanup |
| Ops | Apply migrations `150` + `151` | Ops | Deploy control-plane |

## Finalize note

UX-05-AUDIT **locked** 2026-11-23 (see `09` / `11`). Rows above are deferred follow-ons / ops only — not open P0/P1 defects.

## Closed across audit waves

| Gap | Resolution |
|-----|------------|
| P0 ops exceptions leakage | Migration `150` + BE filter + FE query param |
| TM / sales dual-mode | product/subject → vertical |
| Assignee / unassigned / overdue / team | BE filters + Action Center taxonomy |
| Date filters | `createdAfter` / `dueBefore` |
| Saga inspect | P7 checkpoints + compensations in inspector |
| Ops tasks `verticalId` FE drop | Forwarded in `listOperationalTasks` |
| Identity mark-read merge | Explicit SoT split + Identity link |
| Legacy exception backfill | Migration `151` (NULL = platform-wide) |
| Isolation E2E | smoke + isolation specs |

Do not invent a parallel saga engine or merge identity/Edge notification SoTs without a product decision.
