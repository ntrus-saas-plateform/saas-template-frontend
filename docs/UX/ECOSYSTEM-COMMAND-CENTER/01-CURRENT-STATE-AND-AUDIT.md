# 01 — Current State and Audit

**Module:** Ecosystem (`/edge`)  
**Program:** Okapi Edge Global Console  
**Branch:** `feature/console`  
**Audit date:** 2026-11-23

## Inventory

| Area | Existing implementation | Data source | Authorization | Tests | Actual status |
|------|-------------------------|-------------|---------------|-------|---------------|
| Route `/edge` | `app/(edge-console)/edge/page.tsx` → `EdgeGlobalDashboard` | — | EdgeAuthGate + shell | Component | COMPLETE |
| EdgeShell / Global mode | UX-03 dual chrome; scope chip; workspace banner | Bootstrap / provider | Session + platform | Provider / nav | COMPLETE |
| Nav label “Ecosystem” | `EDGE_NAV_GROUPS` Ecosystem group | Nav registry | Permission-aware | nav-registry | COMPLETE |
| Portfolio (verticals / products / workspaces / backends) | Parallel React Query | `listVerticals`, `listProducts`, bootstrap workspaces, `listBackends` | `platform:verticals:*`, `platform:products:*`, `platform:backends:*` | Helpers + dash | COMPLETE |
| Vertical lifecycle distribution | Client aggregate (paginated, capped 20 pages) | Vertical status field | Same | Helpers | PARTIAL (scan cap disclosed) |
| Ecosystem health | Ops availability + alerts + incidents + BB runtime | `getOperationsOverview`, `getRuntimeStatus` | Ops / workspace:read | Helpers + dash | COMPLETE |
| Tenant ecosystem | Portfolio analytics KPIs | `getTenantPortfolioAnalytics` (P8) | Tenant analytics / search | Dash | COMPLETE |
| Subscriptions | Overview totals | `getSubscriptionOverview` (P5) | Subscriptions read | Dash | COMPLETE |
| Billing | Open invoices | `getBillingOverview` (P6) | Billing read | Dash | COMPLETE |
| Sales / Customers | Accounts total | `getSalesOverview` (P4) | Sales accounts | Dash | COMPLETE |
| Acquisition | Open applications | `getAcquisitionOverview` (P10) | Acquisition read | Dash | COMPLETE |
| Revenue (P11) | Availability surface only — no invented rollups | `getRevenueOverview` | `platform:revenue:read` | Dash | COMPLETE |
| Provisioning | Request stats | `getProvisioningRequestStats` (P7) | Prov requests read | Dash | COMPLETE |
| Backend connectivity | Registry lifecycle ≠ live connectivity; runtime status separate | `listBackends`, `getRuntimeStatus` | Backends / runtime | Helpers | COMPLETE |
| Attention (alerts) | Normalized alerts + deep links | `listOperationalAlerts` | Alerts read | Dash + alert-deep-link | COMPLETE |
| Work Hub overview | Open tasks + open exceptions | Workflow tasks + ops exceptions | Workflow task / risks read | Dash | COMPLETE |
| Command navigation | Filtered `EDGE_NAV_GROUPS` | Nav registry | Permissions | Helpers | COMPLETE |
| Recent ecosystem activity feed | — | No dedicated cross-domain activity aggregation | — | — | MISSING (documented gap) |
| Dedicated ecosystem overview BFF | — | FE aggregates domain overviews | — | — | NOT APPLICABLE (by design) |
| Charts / fabricated trends | Removed / not present | — | — | — | COMPLETE (no fakes) |
| Partial failure | Section-level Unavailable ≠ 0 | Query isError / null parse | Per-domain | Dash tests | COMPLETE |
| Global vs workspace scope | Queries omit `activeVerticalId`; banner when chrome=workspace | Provider | Guard / bootstrap | Dash | COMPLETE |

## Findings (pre-remediation → post)

| ID | Severity | Finding | Disposition |
|----|----------|---------|-------------|
| ECO-F01 | P1 | Exception gate used nonexistent `platform:operations:exceptions:read` | Fixed → `platform:operations:risks:read` (matches BE) |
| ECO-F02 | P1 | Work Hub / revenue / exceptions not wired on UX-03 base | Implemented |
| ECO-F03 | P2 | Backend lifecycle conflatable with connectivity | Explicit copy + separate runtime status |
| ECO-F04 | P2 | Revenue risk of invented rollups | Show P11 availability only; link to `/edge/revenue` |
| ECO-F05 | P2 | No freshness indicator | Manual refresh + `dataUpdatedAt` “Data as of” |
| ECO-F06 | P3 | No recent activity timeline | Gap — avoid raw security events as faux activity |
| ECO-F07 | P3 | Vertical status scan capped at 20×100 | Disclosed in UI |

## Evidence notes

- A rendered KPI is only accepted when backed by an overview/list API and permission gate.
- Successful API call ≠ “all systems healthy”; health uses operations overview availability.
- Navigation links reuse `EDGE_NAV_GROUPS` — no parallel route map.
