# UX01-08 — Workspace Domain Responsibilities

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Purpose

Justify each Workspace rubrique: why it exists, domain ownership, global vs workspace, view vs mutation, SoT, implementation level, dependencies.  
This is a **packaging and ownership** spec — not a mandate to build every sub-feature immediately (mandate §5).

## Entry precondition

Confirmed `activeVerticalId` from server bootstrap.  
If absent → empty state; **never** bind writes to `workspaces[0]` (UX00-CTX-001 / D-04).

---

## 1. Workspace Overview

| Field | Value |
|---|---|
| Why | Orient the operator inside one vertical; surface health and alerts before deep work. |
| Domain | Cross-cutting read model |
| Global / WS | **Workspace** |
| View / Mutation | View + navigate |
| SoT | Aggregates from P5–P11 / P9 alerts — not authoritative ledger |
| Impl | **Partial** — `/edge/workspace` exists; target widgets incomplete (NAV-007) |
| Deps | Bootstrap; ops alerts; permissioned domain counts |
| Data | Vertical display name, KPI cards, alert strip |
| Screens (target) | Workspace home |
| Screens (shipped) | `/edge/workspace` |

## 2. Customers & Commercial

| Field | Value |
|---|---|
| Why | Acquisition and packaging drive the path to subscription. |
| Domain | Sales / Commercial / P10 Acquisition |
| Global / WS | WS **management**; Global **oversight** (G4/G5) |
| View / Mutation | Both |
| SoT | Commercial & Sales services — **not** P6 Billing |
| Impl | Modules **shipped** as Platform routes; Workspace packaging **gap** |
| Deps | Published catalog offers; permissions; mode framing (D-08) |
| Sub-areas | Accounts, leads/prospects, acquisition, pipeline, offers, pricing, quotations (**ABSENT/UNKNOWN** — do not invent) |
| Screens (shipped paths) | `/edge/acquisition`, `/edge/sales`, `/edge/commercial`, `/edge/marketing` |
| Rule | Workspace nav may link these **only** if scoped filter = active vertical and chrome says management — else label “Platform view” or hide |

## 3. Tenants

| Field | Value |
|---|---|
| Why | Tenant is the runtime customer boundary **inside** the vertical. Workspace ≠ Tenant. |
| Domain | **P8** |
| Global / WS | WS manage; Global oversee (G6) |
| View / Mutation | Both (membership permitting) |
| SoT | Tenant management APIs; RQ keys under `tm` **must** include / isolate by vertical (CTX-002) |
| Impl | **Shipped** — `/edge/tenants`, `/edge/tenants/[id]` |
| Deps | `activeVerticalId`; never Tenant IAM (D-13) |
| Sub-areas | Directory, profile, lifecycle, configuration, health, operations link, history |
| Out of scope | Business Organization / Tenant IAM UX |

## 4. Subscriptions

| Field | Value |
|---|---|
| Why | Commercial truth of entitlement to the product. |
| Domain | **P5** (Subscription and Contract Lifecycle) |
| Global / WS | WS manage; Global oversee (G7) |
| View / Mutation | Lifecycle mutations + views |
| SoT | **P5** — entitlements derived here; Billing/Provisioning consume |
| Impl | **Shipped** |
| Deps | Contract rules; commercial offers; provisioning authorization events |
| Sub-areas | Directory, details, contract lifecycle, renewals, up/downgrades, entitlements, suspension/termination |
| Screens | `/edge/subscriptions`, `/edge/subscriptions/[id]` |

## 5. Billing & Finance

| Field | Value |
|---|---|
| Why | Financial truth for the vertical. |
| Domain | **P6** |
| Global / WS | WS operate; Global oversee (G8) |
| View / Mutation | Financial ops + views |
| SoT | **P6** — not Revenue, not Subscription status alone |
| Impl | **Shipped** — cache key hygiene required |
| Deps | Subscription ids; payment provider integrations |
| Sub-areas | Invoices, payments, attempts, refunds (**where supported**), reconciliation, collections (**partial/absent**), analytics |
| Screens | `/edge/billing`, `/edge/billing/portal` |

## 6. Provisioning

| Field | Value |
|---|---|
| Why | Turn entitlement into running capacity and activation. |
| Domain | **P7** |
| Global / WS | Both: Global = control plane; WS = vertical activation path |
| View / Mutation | Workflow mutations + evidence views |
| SoT | **P7** |
| Impl | **Shipped** (many studios/modules) |
| Deps | Placement, BB config, evidence store; subscription authorization |
| Sub-areas | Requests, workflow execution, placement, infra readiness, BB configuration, activation, reconciliation, evidence |
| Nav | Cluster children; include keycloak as labeled ops config (orphan today) |

## 7. Operations

| Field | Value |
|---|---|
| Why | Runtime health and incident response for the vertical. |
| Domain | **P9** (+ BB probes) |
| Global / WS | WS filtered; Global platform ops (G10) |
| View / Mutation | Operational actions + views |
| SoT | Ops services; **redact** BB URL (RUN-001) |
| Impl | **Shipped** module + runtime chips |
| Deps | Permissions; typed alerts (TOP-001); pause poll when hidden (RUN-003 target) |
| Sub-areas | Service health, runtime, incidents, alerts, diagnostics, history |
| Nav rule | Not nested under Tenants (NAV-004) |

## 8. Revenue Intelligence

| Field | Value |
|---|---|
| Why | Decision support for the vertical’s commercial performance. |
| Domain | **P11** |
| Global / WS | WS vertical analytics; Global cross-vertical (G15) |
| View / Mutation | **View only** |
| SoT | Consumer of P5/P6/P8 — **never** ledger SoT |
| Impl | **Shipped** module |
| Deps | Authoritative domains; permission gate |
| Sub-areas | MRR/ARR where meaningful, trends, churn, renewals, conversion, forecasting, profitability (**as data allows**) |

## 9. Workspace Governance

| Field | Value |
|---|---|
| Why | Local administration, membership, scoped security and audit. |
| Domain | Workspace admin APIs + **P12 scoped** |
| Global / WS | **Workspace** (Global keeps platform P12) |
| View / Mutation | Admin mutations + views |
| SoT | Membership / workspace config / scoped audit — **distinct** from `/edge/security` twin |
| Impl | **Partial** — `/edge/workspace/configuration`, `/edge/workspace/administration`; Security twin historically false (NAV-001) |
| Deps | Fix CTX-001 on configuration; define scoped security route or dual-mode page |
| Sub-areas | Configuration, administration, permissions, security, audit |

---

## Summary matrix

| Rubrique | SoT | Impl | Global twin risk |
|---|---|---|---|
| Overview | Aggregate | Partial | Low |
| Customers & Commercial | Sales/Commercial/P10 | Shipped paths / packaging gap | **High** (NAV-001) |
| Tenants | P8 | Shipped | Medium (IA-001) |
| Subscriptions | P5 | Shipped | Medium |
| Billing | P6 | Shipped | Medium |
| Provisioning | P7 | Shipped | Low if clustered |
| Operations | P9 | Shipped | Low |
| Revenue | P11 consumer | Shipped | Medium |
| Governance | WS admin + P12 scoped | Partial | **High** if Security twin |

## Explicitly absent / not invented

Quotations full CLM, advanced collections, forecasting engines, Tenant IAM — mark ABSENT until product confirms; do not imply shipped in UX-02 without backend evidence.
