# UX01-07 — Workspace Information Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Mission

Each Vertical Workspace is the **complete SaaS management environment** for one vertical (product perimeter).

## Entry condition

Confirmed server `activeVerticalId` + successful workspace token/session.  
Without it: empty state “No active workspace” — **never** `workspaces[0]` (CTX-001).

## Target domain structure

### Workspace Overview
Vertical dashboard · business health · commercial performance · acquisition · tenant health · subscription overview · billing overview · provisioning overview · operational alerts.

### Customers & Commercial
Accounts · leads/prospects · acquisition · sales pipeline · offers · pricing · quotations (where supported).

### Tenants
Directory · profile · lifecycle · configuration · health · operations · history.  
**Not** Tenant IAM.

### Subscriptions
Directory · details · contract lifecycle · renewals · up/downgrades · entitlements · suspension/termination. **SoT: P5.**

### Billing & Finance
Invoices · payments · attempts · refunds (if supported) · reconciliation · collections · analytics. **SoT: P6.**

### Provisioning
Requests · workflow execution · placement · infra readiness · BB configuration · activation · reconciliation · evidence. **SoT: P7.**

### Operations
Service health · runtime · incidents · alerts · diagnostics · history. **SoT: P9 (+ BB probes).**

### Revenue Intelligence
MRR/ARR where meaningful · trends · churn · renewals · conversion · forecasting · profitability analytics. **Consumer of SoT — P11.**

### Workspace Governance
Configuration · administration · permissions · security · audit (**scoped**).

## Implementation levels (UX-00 grounded)

| Area | Level | Evidence |
|---|---|---|
| Overview `/edge/workspace` | Partial | Empty without vertical; stub vs target |
| Configuration / Administration | Partial | CTX-001 risk historically |
| Tenants / Subs / Billing / Sales / Acq / Revenue / Prov | Exist as Platform routes | Packaged as Workspace management when mode=workspace |
| Workspace Security twin | False twin historically | Must be scoped or removed (NAV-001) |
| Full quotations/collections/etc. | Absent / unknown | Mark TARGET/ABSENT — do not invent |

## Global vs Workspace placement

| Capability | Global | Workspace |
|---|---|---|
| Cross-vertical tenant list | Yes | No (filtered to active) |
| Tenant mutate in vertical | Elevated/platform or via enter WS | Yes |
| Portfolio studio | Yes | Link out |
| Workspace memberships | No | Yes |

