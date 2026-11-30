# UX01-09 — Workspace Navigation

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Target Workspace sidebar groups

| Group | Items |
|---|---|
| Overview | Workspace home, Configuration |
| Customers & Commercial | Acquisition, Sales, Commercial (scoped), Offers/Plans |
| Tenants | Directory, (detail via resource nav) |
| Subscriptions | Directory |
| Billing | Invoices/Billing, Portal (if permitted) |
| Provisioning | Requests, Lifecycle, Readiness/Activation, Evidence, Reconciliation, Keycloak (ops config — labeled) |
| Operations | Operations, Runtime diagnostics entry |
| Intelligence | Revenue |
| Governance | Administration, Scoped Security, Scoped Audit |

## Rules

1. Show Workspace groups only when `mode=workspace` && confirmed vertical.  
2. No item may reuse Global Security/Commercial href **unless** page is dual-mode aware and labeled.  
3. Permission filter on every item.  
4. Provisioning clustered (not 14 flat peers).  
5. Operations is **not** nested under Tenants (NAV-004).

## Breadcrumb

`Workspace / {VerticalName} / {Domain} / {Resource}`

## Mobile

Drawer lists groups; Overview + Tenants + Subs + Billing + Ops + Switch remain reachable.

