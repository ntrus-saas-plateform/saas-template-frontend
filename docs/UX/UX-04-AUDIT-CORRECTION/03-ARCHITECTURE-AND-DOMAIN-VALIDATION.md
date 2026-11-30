# 03 — Architecture and Domain Validation

## Workspace identity

| Rule | Evidence | Result |
|------|----------|--------|
| Vertical = Product = Workspace | Bootstrap `activeWorkspace.vertical.id` = `activeVerticalId`; nav `hrefForVertical` | Pass |
| No invent first workspace | `resolveConfirmedVerticalId` — only confirmed session fields | Pass |
| Workspace ≠ tenant | TM under `/edge/tenants`; customers under sales accounts; banner copy on dashboard | Pass |
| Customer ≠ tenant ≠ subscription | Distinct modules + permissions | Pass |

## Domain ownership

| Domain | FE surface | Authority |
|--------|------------|-----------|
| P5 | `/edge/subscriptions` | Subscription APIs |
| P6 | `/edge/billing` | Billing APIs |
| P7 | `/edge/provisioning-requests` | Provisioning request APIs |
| P8 | `/edge/tenants` | Tenant management (`tm` keys) |
| P9 | `/edge/operations` | Ops overview/alerts/incidents |
| P10 | `/edge/acquisition` | Acquisition module |
| P11 | `/edge/revenue` | Revenue overview + dual-mode lists |
| Governance | Global admins/security/audit | Global chrome |

No FE-owned financial truth or fake activation observed in audited paths.

## Global vs Workspace

- `EDGE_NAV_GROUPS` = Global Console.
- `EDGE_WORKSPACE_GROUPS` = workspace chrome when `chromeMode === "workspace"`.
- Shared domain routes (sales/billing/…) are dual-mode via `activeVerticalId` omit/pass pattern.
- Platform-only segments (`administrators`, `security`, `backends`) blocked from workspace prefix management (`workspace-route-policy.ts`).
