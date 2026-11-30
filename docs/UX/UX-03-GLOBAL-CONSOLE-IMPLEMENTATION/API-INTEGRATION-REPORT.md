# UX-03 — API Integration Report

| Widget / area | API | Permission(s) | Notes |
|---------------|-----|---------------|-------|
| Verticals count + status distribution | `listVerticals` (paged) | `platform:verticals:read` | Client aggregates up to 20×100; `scannedAll` caption |
| Catalog products count | `listProducts` | `platform:products:read` | `limit=1` + pagination.total |
| Workspaces | bootstrap via provider | session | Not invented |
| Tenant portfolio | `getTenantPortfolioAnalytics` | TM analytics/search | Ecosystem (no verticalId) |
| Subscriptions | `getSubscriptionOverview` | subscriptions read | Parsed; missing fields → Unavailable |
| Billing | `getBillingOverview` | billing read | openInvoices / money fields; `—` when absent |
| Sales | `getSalesOverview` | sales accounts/analytics | accountsTotal; envelope unwrap |
| Acquisition | `getAcquisitionOverview` | acquisition read | applicationsOpen |
| Ops health | `getOperationsOverview` | operations overview | availability + counts |
| Alerts | `listOperationalAlerts` | alerts read | First 6; deep-link incident/alert |
| Prov stats | `getProvisioningRequestStats` | provisioning_requests:read | total/failed/… |
| Backends | `listBackends` | backends:read | length + registry FilterBar |
| BB runtime | `getRuntimeStatus` | ops/workspace read | businessBackend.status |
| Audit events | `listAuditEvents` | audit:read | CSV export; no invented rows |
| Security MFA | `getSecurityMfaState` | security:policies:read | Structured posture; unknown fields not invented |

No new backend endpoints were invented.
