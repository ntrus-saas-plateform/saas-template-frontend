# 11 — Workflow Orchestration and Recovery

## UX-05 reuse

Commercial Ecosystem does **not** embed a second workflow engine. Cross-domain journeys use existing Workflow / Work Hub (`/edge/work`) and domain outbox/inbox handlers (e.g. P10 subscription handoff).

## Correlation

Stable IDs come from owning domains (application, opportunity, quotation, handoff, subscription, invoice, provisioning op). FE never generates fake correlation IDs for display as truth.

## Recovery posture

| Failure | Recovery owner | CE role |
|---------|----------------|---------|
| Failed subscription handoff | Acquisition/Subscriptions handlers + ops | Link + overview Unavailable/error |
| Invalid pricing reference | Commercial / Sales quote validation | Studio readiness signals |
| Billing integration failure | Billing | Billing KPI Unavailable |
| Blind non-idempotent retry | Forbidden | No CE retry buttons for create-subscription |

Partial domain outage: independent React Query queries — one failing domain does not blank the entire supervision page.
