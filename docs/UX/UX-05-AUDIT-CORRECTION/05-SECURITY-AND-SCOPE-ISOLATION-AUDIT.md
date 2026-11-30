# 05 — Security and Scope Isolation Audit

## Controls

| Control | Evidence |
|---------|----------|
| BE AuthZ on all Work Hub APIs | Controllers + `RequireEdgePermissions` |
| Optional workspace guard | `EdgeOptionalWorkspaceGuard` |
| Query keys include `activeVerticalId` | `edge-work-hub.tsx` |
| Cache clear on switch | `edge-platform-provider` workspace prefixes |
| Recon exceptions global-only | `chromeMode === "global"` |
| Approval SoD | BE assert helpers (sales/sub/ops changes) |
| Ops exceptions vertical | Migration `150` + `vertical_id = :id` |
| TM exceptions vertical | `edge_p8_tenants.product_id → edge_products.vertical_id` |
| FE gate ≠ security | Mutations still BE-authorized |

## Cross-workspace tests

| ID | Scenario | Result |
|----|----------|--------|
| UX05-T01/T02 | Scoped list keys / verticalId args | Pass (unit + hub test) |
| UX05-T03 | Direct other-workspace resource | Relies on BE AuthZ + scoped lists — E2E full matrix auth-gated |
| UX05-T08/T09 | Unauthorized / self-approval | BE SoD + FE permission hide |
| UX05-T12 | Notification isolation | Alerts/deliveries pass `verticalId` |
| UX05-T14 | Exception retry | `platform:workflow:retry` gated |
| UX05-T16 | Deep link | Domain pages enforce AuthZ |
| UX05-T17 | API failure | `EdgeErrorState` (incl. tasks/approvals/deliveries/alerts) |

## Findings remediations

- **P0 F-UX05-001** ops exceptions leakage → CLOSED (migration + BE + FE query param)
- **P1** TM exceptions unscoped → CLOSED
- **P1** assign / acknowledge → CLOSED (Claim + Acknowledge)

## Residual risks

- Full dual-workspace Playwright matrix requires `EDGE_E2E_AUTH` in CI (P2).
- Legacy ops exceptions with `vertical_id IS NULL` excluded from workspace lists (by design until backfill).
- Sales approvals list still platform-scoped at API (no vertical column) — residual P2.
