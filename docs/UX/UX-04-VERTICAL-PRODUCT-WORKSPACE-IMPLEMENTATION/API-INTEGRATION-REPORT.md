# UX-04 — API Integration Report

| Area | Operation | Scope param | Notes |
|------|-----------|-------------|-------|
| Tenants | `getTenantPortfolioAnalytics` | `verticalId` | Dashboard + TM |
| Subscriptions | `getSubscriptionOverview` / `listSubscriptions` | `verticalId` | Overview + registry |
| Billing | `getBillingOverview` / accounts / payments / invoices | `verticalId` | Dual-mode |
| Sales | overview + accounts / contacts / leads / opps / quotes / contracts / orders | `verticalId` | Dual-mode |
| Acquisition | overview + products / plans / prospects / leads / forms / applications / documents / quotations / checkouts / handoffs | `verticalId` | Dual-mode |
| Ops | overview + alerts / incidents / major | `verticalId` | Service → vertical |
| Provisioning | `listProvisioningRequests` / `getProvisioningRequestStats` | `verticalId` | Dual-mode |
| Revenue | `getRevenueOverview` | `verticalId` | Dashboard |
| Runtime | `getRuntimeStatus` | platform | BB status |
| Memberships | `listVerticalMemberships` | path id | Admin page |
| Config | `getWorkspaceConfiguration` | path id | Config page |

No invented endpoints. Omit `verticalId` = platform-wide (global console).
