# 02 — UX-05 Implementation Inventory

Post-remediation status (2026-11-23).

| Feature | Frontend | Backend/API | Authorization | Tests | Actual status |
|---------|----------|-------------|---------------|-------|---------------|
| Route `/edge/work` | `app/(edge-console)/edge/work/page.tsx` | — | Edge session | e2e smoke | COMPLETE |
| Work Hub shell | `edge-work-hub.tsx` | — | `anyAccess` multi-perm | unit | COMPLETE |
| Overview KPIs | Section overview | Compose lists | Per-queue | unit | COMPLETE |
| Journeys | Templates + deep links | Domain pages | Read-only | unit | COMPLETE |
| Workflow Center | List + stages + DLQ + retry + pagination | `/workflows` dual-mode | `workflow:read` / `retry` | unit + e2e | COMPLETE |
| Action Center | Ops tasks + WF tasks + Claim | `/operations/tasks`, `/workflow-tasks`, assign | task read/assign | unit | PARTIAL (no team/my/reassign taxonomy beyond API) |
| Approval Center | Sales / WF / Sub / Ops changes | Domain decide APIs + SoD | Domain perms | unit | COMPLETE |
| Activity Center | Audit projection | `/audit` | `audit:read` | — | COMPLETE |
| Notification Center | Alerts + Ack + deliveries | alerts/notifications dual-mode | alerts read/manage | unit | PARTIAL (no identity mark-all-read SoT) |
| Exception Center | Recovery / ops / TM / recon | Dual-mode ops+TM; recon global | Domain perms | unit | COMPLETE |
| CMD+K Work Hub | `WORK_HUB_COMMAND_SHORTCUTS` | — | — | isolation test | COMPLETE |
| Nav / topbar / crumbs | nav-registry, top-bar, route-crumbs | — | requiredAnyPermissions | — | COMPLETE |
| Saga timeline API | FE composition only | No public saga inspect API | — | — | BLOCKED BY BACKEND |
| Date/owner filters | Status + search | Limited filter contracts | — | — | PARTIAL / BLOCKED BY BACKEND |
| Formal a11y cert | Labels/regions | — | — | — | MISSING (practices only) |

## Key files

- FE: `components/edge/cross-workspace/edge-work-hub.tsx`, `lib/edge/work-hub.ts`, `lib/api/edge.ts`
- BE: `pg-operations.repository.ts`, `pg-workflow.repository.ts`, `pg-subscription.repository.ts`, `pg-tenant-management.repository.ts`
- Migration: `150_edge_p9_operational_exceptions_vertical.sql`
