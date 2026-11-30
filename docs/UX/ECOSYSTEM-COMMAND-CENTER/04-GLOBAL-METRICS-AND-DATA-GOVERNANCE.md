# 04 — Global Metrics and Data Governance

## Rules

1. Unavailable / error / forbidden → display **Unavailable** or **—**, never invent **0**.
2. Every KPI names its authoritative API.
3. Monetary rollups across currencies are **not** performed on this page.
4. P11 revenue shows **availability** only; amounts live in `/edge/revenue`.
5. Freshness: React Query `dataUpdatedAt` (“Data as of”) + explicit Refresh.

## Metric catalog

| Metric | Definition | Source | Scope | Period | Aggregation | Auth | Drill-down |
|--------|------------|--------|-------|--------|-------------|------|------------|
| Verticals / products | Count of vertical records | `listVerticals` pagination total | Global | Point-in-time | Server total; status histogram client-side | `platform:verticals:read` | `/edge/verticals` |
| Catalog products | Product catalog count | `listProducts` | Global | Point-in-time | pagination.total | `platform:products:read` | `/edge/catalog` |
| Accessible workspaces | Bootstrap workspace list length | Edge platform bootstrap | Actor | Point-in-time | Count | Session | — |
| Business Backends | Registered backends | `listBackends` | Global | Point-in-time | Array length + lifecycle histogram | `platform:backends:read` | `/edge/backends` |
| Tenants total / active / provisioning / attention | Portfolio analytics | `getTenantPortfolioAnalytics` | Global | Snapshot | Server aggregates; attention = pendingReview+exceptionsActive+degraded | Tenant analytics | `/edge/tenants` |
| Subscriptions total / active | Subscription overview | `getSubscriptionOverview` | Global | Snapshot | Server | Subscriptions read | `/edge/subscriptions` |
| Open invoices | Billing overview | `getBillingOverview` | Global | Snapshot | Server field `openInvoices` or `invoiceCount` | Billing read | `/edge/billing` |
| Customers & accounts | Commercial accounts total | `getSalesOverview.accountsTotal` | Global | Snapshot | Server | Sales accounts | `/edge/customers` |
| Acquisition open apps | Open applications | `getAcquisitionOverview` | Global | Snapshot | Server | Acquisition | `/edge/acquisition` |
| Revenue overview | P11 availability enum | `getRevenueOverview` | Global | asOf | No FE rollup | `platform:revenue:read` | `/edge/revenue` |
| Provisioning total / requested / failed | Request stats | `getProvisioningRequestStats` | Global | Snapshot | Server | Prov requests | `/edge/provisioning-requests` |
| Platform availability | Ops availability | `getOperationsOverview` | Global (omit verticalId) | Snapshot | Server | Ops overview | `/edge/operations` |
| Active alerts / open / major incidents | Ops counters | Same | Global | Snapshot | Server | Ops overview | `/edge/operations` |
| BB runtime | Runtime connectivity status | `getRuntimeStatus` | Platform | Near-live (15s poll) | Server | workspace:read / ops | `/edge/backends` |
| Open workflow tasks | Tasks with status OPEN | `listWorkflowTasks` | Global | Point-in-time | `total` | `platform:workflow_task:read` | `/edge/work?section=actions` |
| Open exceptions | Ops exceptions OPEN | `listOperationalExceptions` | Global | Point-in-time | `total` | `platform:operations:risks:read` | `/edge/work?section=exceptions` |

## Partial failure semantics

| Condition | UI |
|-----------|-----|
| Query error / null parse | “Unavailable” |
| Permission denied (gate off) | Section omitted or “—” / “No permission” |
| Empty list with success | “0” or “No open alerts returned” |
| Revenue UNAVAILABLE | Explicit Unavailable — no synthetic money |

## Currency

No multi-currency consolidation on Ecosystem. Billing amounts (if ever shown) must retain source currency; currently only invoice **counts** are shown.
