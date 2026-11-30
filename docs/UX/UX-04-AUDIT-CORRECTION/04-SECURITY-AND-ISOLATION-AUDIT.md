# 04 — Security and Isolation Audit

## Controls verified

| Control | Evidence | Result |
|---------|----------|--------|
| Switch AuthZ | `edgeApi.switchWorkspace` + local membership/lifecycle checks | Pass |
| Exit/revoke | `revokeWorkspaceSession` + cache clear | Pass |
| Optional workspace guard | BE `EdgeOptionalWorkspaceGuard` validates session hash, membership, vertical | Pass |
| Cache clear on switch | `removeQueries` for `edge`, `tm`, `p9` | Pass |
| chromeMode | Derived only from confirmed `activeVerticalId` | Pass |
| Prefixed deep links | Activate only if membership; else empty / redirect policy | Pass |
| FE permission ≠ AuthZ | Gates hide UI; mutations still hit BE `@RequireEdgePermissions` | Pass |

## Defects remediating isolation

| ID | Issue | Fix |
|----|-------|-----|
| F-AUD-001 | Alerts Attention / header fetched platform-wide | Pass `verticalId` to `listOperationalAlerts` |
| F-AUD-002–005 | Cross-vertical React Query reuse for secondary lists | Include `activeVerticalId` in keys |

## Residual

- Secondary P6/P5/P11 list **body** filters incomplete where schema lacks `vertical_id` — mitigated by cache clear + keys; not full server-side isolation for those tables.
- Direct URL to UUID detail of another vertical: route policy ejects incompatible paths on switch; resource AuthZ remains BE.

## Sensitive ops

Billing mutations, provisioning cancel, membership invite remain permission-gated and server-authoritative. No secrets rendered on dashboards.
