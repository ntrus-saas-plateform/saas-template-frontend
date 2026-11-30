# 05 — Activity, Notification, Exception Implementation

## Activity (`section=activity`)

- Source: `listAuditEvents({ verticalId })`.
- Explicitly **not** a complete business ledger; tenant activity remains on tenant detail.
- Workflow journey timelines use P7 steps + history (inspector), not a second audit DB.

## Notifications (`section=notifications`)

| Feed | API |
|------|-----|
| Operational alerts | `listOperationalAlerts({ verticalId })` + deep-links |
| Delivery log | `listNotificationDeliveries({ verticalId })` |

Topbar bell remains ops-alert inbox; CMD+K / Work Hub link into notifications.

Identity shell `users/me/notifications` is **not** merged (separate SoT).

## Exceptions (`section=exceptions`)

| Domain | API | Actions |
|--------|-----|---------|
| P9 recovery | `listRecoveryOperations({ verticalId })` | Open Ops recovery |
| P9 ops | `listOperationalExceptions` | `flagExpiredOperationalExceptions` |
| P8 TM | `listTenantExceptions` | `expireTenantExceptions` |
| P6 recon | `listReconciliationExceptions` (global) | `resolveReconciliationException` |

Failed workflows: authorized `retryWorkflow` from journey inspector when state is FAILED/TIMED_OUT.

Finalize lock 2026-11-23: recovery/exception mutations + notification SoT split documented (see `08` / `09`).
