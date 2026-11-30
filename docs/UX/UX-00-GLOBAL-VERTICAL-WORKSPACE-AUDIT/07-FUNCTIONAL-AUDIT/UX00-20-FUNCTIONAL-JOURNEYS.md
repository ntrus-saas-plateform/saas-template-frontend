# UX00-20 — Functional Journeys

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23  
> Status legend: **Implemented** (code path exists) · **Partial** · **Absent** · **NOT VERIFIED** (no E2E this pass)

## Journey 01 — Initial platform access

| Step | Status | Evidence |
|---|---|---|
| Authentication (Keycloak Edge realm) | Implemented | edge-auth BFF + EdgeAuthGate |
| Bootstrap | Implemented | edge-bootstrap aggregate |
| Permissions load | Implemented | effective-permissions in bootstrap |
| Workspaces load | Implemented | GET workspaces |
| Active context resolve | Partial | Session + fallback `[0]` (CTX-001) |
| Shell display | Implemented | EdgeShell |
| Error handling | Implemented | AuthGate bootstrap error / session expired |

## Journey 02 — Workspace switching

| Step | Status | Evidence |
|---|---|---|
| Open switcher | Implemented | WorkspaceSwitcher |
| Select / authorize | Implemented | CP membership + operational vertical |
| Mutation | Implemented | POST switch + session rotate |
| Refresh session | Implemented | BFF cookie + session.refresh |
| Cache reconcile | Partial | Only `["edge"]`; `tm` leak (CTX-002) |
| Permissions refresh | Implemented (intended) | Bootstrap invalidate |
| Navigation policy | Absent | No route compatibility |
| Confirmation / errors | Partial | Switcher pending; CMD silent; no toast |

## Journey 03 — Customer to tenant

| Step | Status | Evidence |
|---|---|---|
| Acquisition | Implemented | `/edge/acquisition` + public acquire routes (dirty tree) |
| Customer/account | Implemented | Sales studio accounts |
| Offer / plan | Implemented | Commercial studio |
| Subscription | Implemented | Subscriptions studio |
| Commercial authorization | Partial | Domain APIs exist; E2E chain NOT VERIFIED |
| Tenant creation | Implemented | TM register + provisioning requests |
| Provisioning | Implemented | P7 modules / requests |
| Readiness / activation | Implemented | Activation + readiness modules |
| Payment vs activation vs contract | Partial | Separate domains in code; coupling E2E NOT VERIFIED |

## Journey 04 — Tenant lifecycle

| Step | Status | Evidence |
|---|---|---|
| Search / open | Implemented | TM module |
| Config / policies | Implemented | Detail module forms |
| Suspend / reactivate | Implemented | Module permissioned actions |
| Audit | Partial | Audit page + TM activity; completeness NOT VERIFIED |

## Journey 05 — Subscription lifecycle

| Step | Status | Evidence |
|---|---|---|
| Create / change plan | Implemented | Subscriptions pages + perms |
| Renew / suspend / cancel | Implemented | Detail workspace actions |
| Entitlements | Implemented | Detail entitlements queries |

## Journey 06 — Billing lifecycle

| Step | Status | Evidence |
|---|---|---|
| Invoices / payments / collections | Implemented | Billing studio |
| Failure / recon | Implemented | Recon tabs/APIs present |
| Refund | PARTIALLY CONFIRMED | API surface exists; full UX path NOT VERIFIED |

## Journey 07 — Runtime incident

| Step | Status | Evidence |
|---|---|---|
| Detection | Partial | Runtime dots + ops health + alerts |
| Scope ID | Partial | Vertical dots vs global BB; ops overview |
| Navigate to resource | Partial | Alerts always → `/edge/operations` (TOP-001) |
| Action / resolve / audit | Partial | Ops module; E2E NOT VERIFIED |

## Note

No Playwright/lab E2E executed for journeys 01–07 in this UX-00 pass. Unit test executed: `runtime-status.test.tsx` — **6 passed**.
