# 02 — Workflow Orchestration Architecture

## Principle

Frontend invokes backend-authorized workflows and displays authoritative results. React does not own saga state.

## Sources

| Concern | Source of truth |
|---------|-----------------|
| Workflow instances / steps / DLQ | P7 workflow engine (`/workflows*`) |
| Human tasks / approve-reject | `workflow-tasks` |
| Ops tasks | P9 `operations/tasks` |
| Sales approvals | Sales governance |
| Subscription approvals | P5 `subscriptions/approvals` |
| Ops / TM / billing exceptions | Respective domain APIs |
| Alerts / delivery log | P9 operations |
| Security activity | `audit` events |

## Context model

- Query keys include `activeVerticalId`.
- Ops lists pass `verticalId` when dual-mode is supported.
- Billing recon exceptions remain **platform-wide** (no vertical column) — Global-only in Exception Center.
- Workspace switch lifecycle (`validating→switching→synchronizing`) is a **client Action Center** signal, not a server task.

## Handoffs

Work Hub rows deep-link to authoritative domain pages (workflow studio, ops, sales governance, tenants, billing recon, audit).

Finalize lock 2026-11-23: architecture unchanged; FE journey timeline remains a composition over these sources (no parallel saga SoT).
