# 06 — API Integration Report

## Wired endpoints (FE → BE)

| Method | Path | Used by |
|--------|------|---------|
| GET | `/workflows` (instances, `verticalId`) | Workflows |
| GET | `/workflows/:id/steps` | Stage rail |
| GET | `/workflows/dead-letters` | Workflows |
| GET | `/workflow-tasks` | Actions / Approvals |
| POST | `/workflow-tasks/:id/approve\|reject` | Approvals |
| GET | `/operations/tasks` | Actions |
| GET | `/operations/changes` | Approvals |
| POST | `/operations/changes/:id/approve\|reject` | Approvals |
| GET | `/operations/exceptions` | Exceptions |
| GET | `/operations/alerts` | Notifications |
| GET | `/operations/notifications` | Delivery log |
| GET | `/sales/approvals` | Approvals |
| POST | `/sales/approvals/:id/decision` | Approvals |
| GET | `/subscriptions/approvals` (`verticalId`) | Approvals |
| POST | `/subscriptions/:id/approve` | Approvals |
| POST | `/subscriptions/:id/changes/:changeId/approve\|reject` | Approvals |
| GET | `/tenant-management/exceptions` | Exceptions |
| GET | `/billing/reconciliation/exceptions` | Exceptions (global) |
| GET | audit events | Activity |

## Composed (FE) — not new BE SoTs

| Capability | Status |
|------------|--------|
| Journey correlation timeline | Composed from workflow steps + history + related subscription/provisioning links (`buildWorkflowJourneyTimeline`) — no unified saga API invented |
| Action / Approval / Exception centers | Compose domain lists + permission-gated mutations |
| Notification feeds | Edge ops alerts + deliveries; identity notifications stay separate |

## Missing / deferred (not invented)

| Desired UX-05 capability | Status |
|--------------------------|--------|
| Unified BE cross-domain saga timeline API | Deferred — FE composition sufficient for hub |
| Unified user notification feed for Edge | Intentional SoT split (ops vs identity) |
| Server-persisted “Action Center” entity | Deferred — compose domain tasks |
| Full Playwright dual-workspace E2E with auth | Smoke + scaffolds (`EDGE_E2E_AUTH`) |
