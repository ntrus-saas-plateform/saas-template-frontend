# UX00-21 — Functional Gap Analysis

> **Date:** 2026-11-23

## Gaps vs target model

| Expected | Current | Gap type | Severity driver |
|---|---|---|---|
| Distinct Global Console mode | Single chrome “Platform control” | IA | P1 NAV-003 |
| Complete Vertical Workspace nav | Stub + false Commercial/Security links | IA / packaging | P1 NAV-001/007 |
| Supervision ≠ management surfaces | Same routes for both | Ownership clarity | P2 IA-001 |
| Atomic context switch UX | Server OK; UI/cache weak | Context | P0/P1 |
| Typed incident deep links | Alerts → /operations | Ops UX | P1 TOP-001 |
| Workspace-scoped security/audit | Global pages only | Coverage | P2 |
| Nav/CMD/permission single registry | Three divergent definitions | Governance | P4→P1 dependency |

## Domain packaging (exist but misplaced)

Sales, Commercial, Billing, Subscriptions, Tenants, Acquisition, Revenue, most Provisioning: **Implemented as Platform routes**, optionally filtered by `activeVerticalId` — **not** presented as Vertical Workspace first-class IA.

## Explicitly out of Edge (not gaps)

Tenant IAM / Business Organization UX in Business Backend — **not** an Edge console gap.
