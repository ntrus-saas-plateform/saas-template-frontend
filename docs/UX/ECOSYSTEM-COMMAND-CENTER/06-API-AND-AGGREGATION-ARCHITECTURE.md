# 06 — API and Aggregation Architecture

## Decision

**No new monolithic `/ecosystem/overview` BFF** in this wave. The Global Console composes existing domain overview/list contracts in parallel via React Query. Domain services remain systems of record.

## Capability matrix

| Capability | Existing contract | Owner | Scope | Authorization | Status |
|------------|-------------------|-------|-------|---------------|--------|
| Products count | `GET …/products` | Catalog | Global | products:read | Reused |
| Verticals + status | `GET …/verticals` | Verticals | Global | verticals:read | Reused (+ FE histogram) |
| Tenant portfolio | Tenant portfolio analytics | P8 | Global | tenant analytics | Reused |
| Subscriptions overview | Subscription overview | P5 | Global | subscriptions:read | Reused |
| Billing overview | Billing overview | P6 | Global | billing:* | Reused |
| Sales overview | Sales overview | P4 | Global | sales:accounts:read | Reused |
| Acquisition overview | Acquisition overview | P10 | Global | acquisition:read | Reused |
| Ops overview / health | Operations overview (+ health alias) | P9 | Dual-mode; FE omits verticalId | operations:overview:read | Reused |
| Alerts | listOperationalAlerts | P9 | Global | alerts:read | Reused |
| Exceptions | listOperationalExceptions | P9 | Global | risks:read | Reused |
| Provisioning stats | getProvisioningRequestStats | P7 | Global | provisioning_requests:read | Reused |
| Backends registry | listBackends | Registry | Global | backends:read | Reused |
| Runtime status | getRuntimeStatus | Platform | Platform | workspace:read / ops | Reused |
| Workflow tasks | listWorkflowTasks | Workflow | Global | workflow_task:read | Reused |
| Revenue overview | getRevenueOverview | P11 | Global | revenue:read | Reused (availability only) |

## FE aggregation helpers

`lib/edge/global-dashboard.ts`:

- `unwrapData`, `pickNumber`, `unwrapListTotal` — no invented zeros
- Domain parsers for subscription / billing / sales / provisioning
- `aggregateVerticalStatusCounts`, `aggregateBackendLifecycleCounts`
- `ecosystemHealthFromOps`, `normalizeOperationalAlerts`, `filterQuickNav`

## Partial failure

Each query is independent. Core portfolio loading spinner / error only for products+verticals; other sections degrade locally.

## Backend changes this wave

No new Ecosystem-specific controller required. Exception permission alignment uses existing `platform:operations:risks:read` (controller already wired).
