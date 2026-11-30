# 07 — Security and Scope Validation

## Controls

| Control | Implementation |
|---------|----------------|
| Permission-gated sections | Each queue checks real Edge permissions before fetch/mutation |
| Workspace dual-mode | `verticalId` on ops alerts/tasks/changes/recovery/deliveries when active |
| Workflow dual-mode | Instance list filters via `product_id ∈ edge_products.vertical_id` |
| Subscription approvals dual-mode | `listSubscriptionApprovals({ verticalId })` via `edge_subscriptions.vertical_id` **or** product→vertical |
| Ops exceptions | No `service_id` / `vertical_id` column — remain platform-wide at SQL (hub still permission-gated) |
| Query isolation | Keys include `activeVerticalId` |
| Global ≠ mutate | Overview visibility does not add mutation rights |
| Approval SoD | Decisions only via domain APIs; buttons gated by manage/approve perms |
| Recon isolation | Platform-wide recon exceptions hidden in workspace chrome |
| No fake approve | Mutations call BE; errors surface via `EdgeErrorState` |

## Residual risks

- Full dual-workspace Playwright switch matrix still auth-gated (`EDGE_E2E_AUTH`) — not a AuthZ model defect.
- Identity notifications remain a separate SoT from Edge ops alerts (intentional).
- Formal a11y certification not claimed; Work Hub applies labels/regions/captions.
- P9 operational exceptions table has no vertical/service column — workspace chrome cannot SQL-scope that queue without a schema follow-on.
- Notification delivery vertical scope requires `related_incident_id` linkage; unlinked deliveries are excluded in workspace mode.
