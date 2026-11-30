# 07 — Remediation Log

| Finding ID | Severity | Root cause | Affected files | Corrective implementation | Tests | Final status |
|------------|----------|------------|----------------|---------------------------|-------|--------------|
| F-UX05-001 | P0 | `listExceptions` ignored `verticalId`; no column; FE dropped query param | migration `150_*`, `operations.types.ts`, `pg-operations.repository.ts`, use-case/DTO/controller, `edge.ts`, types | Add `vertical_id`, filter, wire create+list, FE `toQuery` | hub unit asserts verticalId | **CLOSED** |
| F-UX05-008 | P1 | TM exceptions unscoped | `GovernanceListQueryDto`, TM port/use-case/repo, `edge.ts`, hub | product→vertical subquery + FE pass | hub unit | **CLOSED** |
| F-UX05-002 | P1 | Assign API unused in hub | `edge-work-hub.tsx` | Claim → `assignWorkflowTask` for unassigned | unit mocks | **CLOSED** |
| F-UX05-003 | P1 | No alert acknowledge in hub | `edge-work-hub.tsx` | Acknowledge → `acknowledgeOperationalAlert` | unit mocks | **CLOSED** |
| F-UX05-ACCESS | P1 | `anyAccess`/nav incomplete (prior) | hub + `nav-registry.ts` | Include changes/recovery/recon + nav perms | — | **CLOSED** (prior wave + verified) |
| F-UX05-ERR | P1 | Error shown as empty | hub | EdgeErrorState branches | — | **CLOSED** (prior + ack/assign errors) |
| F-UX05-004 | P2 | No date/owner filters | — | Deferred — BE filter contracts limited | — | **OPEN** |
| F-UX05-005 | P2 | No pagination | hub workflows | Offset previous/next | hub unit offset:0 | **CLOSED** (workflows) |
| F-UX05-006 | P2 | SoD “missing” | — | Verified BE enforces SoD | BE specs exist | **CLOSED** (false positive) |
| F-UX05-007 | P3 | Saga API | — | Document BLOCKED | — | **OPEN / BLOCKED** |
| F-UX05-CMD | P3 | CMD missing workflows | `work-hub.ts` | Added workflows shortcut | isolation test | **CLOSED** |
| F-UX05-SALES-V | P2 | Sales approvals unscoped | sales port/repo/UC/controller, `edge.ts`, hub | Dual-mode `verticalId` via subject joins | hub unit | **CLOSED** |
| F-UX05-ASSIGN | P2 | No my/unassigned Action Center | workflow filter DTO/repo/controller, hub | assignee + unassignedOnly + All/My/Unassigned UI | hub unit + e2e | **CLOSED** |
| F-UX05-E2E | P2 | Thin smoke coverage | `e2e/edge-work-hub-smoke.spec.ts` | All sections + unauth API matrix | e2e (auth-gated) | **CLOSED** (deep dual-switch still CI-cred) |
| F-UX05-DATE | P2 | No date filters | workflow DTO/repo/controllers, hub `WorkFilters` | `createdAfter` / `dueBefore` + date UI | unit helpers | **CLOSED** |
| F-UX05-OVERDUE | P2 | No overdue Action Center view | hub assignment filter + BE dueBefore | Overdue taxonomy (not fake escalation) | unit | **CLOSED** |
| F-UX05-SAGA-UI | P3 | No saga visibility | hub inspector | Correlation + executionContext keys (no new SoT) | unit | **CLOSED** (public saga API still deferred) |
| F-UX05-ISO-E2E | P2 | Isolation E2E thin | `e2e/edge-work-hub-isolation.spec.ts` | UX05-T03/T08/T12 scaffolds | e2e | **CLOSED** (auth deep switch CI-cred) |
| F-UX05-SAGA-API | P3 | Saga inspect unused | hub inspector + existing P7 endpoints | checkpoints + compensations panels | unit mocks | **CLOSED** |
| F-UX05-TEAM | P2 | No team queue | ops `teamOnly` + hub TEAM filter | assigned_team filter | — | **CLOSED** (membership engine deferred) |
| F-UX05-OPS-VID | P1 | FE dropped ops tasks verticalId | `edge.ts` listOperationalTasks | Forward verticalId | hub unit | **CLOSED** |
| F-UX05-151 | Ops | Legacy exception backfill | migration `151_*` | Document NULL=platform-wide | — | **CLOSED** |

## Prior wave (still valid)

- Dual-mode workflows, alerts, changes, recovery, tasks, deliveries, subscription approvals product OR vertical.
