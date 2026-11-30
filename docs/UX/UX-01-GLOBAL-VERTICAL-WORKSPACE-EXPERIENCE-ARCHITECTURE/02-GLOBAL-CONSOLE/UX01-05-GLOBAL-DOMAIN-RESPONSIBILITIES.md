# UX01-05 — Global Domain Responsibilities

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Purpose

Define **non-overlapping responsibilities** for each Global Console domain. Companion to UX01-04 (IA map). Workspace counterparts: UX01-07 / UX01-08.

## Shared rules for all Global domains

| Rule | Detail |
|---|---|
| Supervision default | Global prefers cross-vertical **read / oversee**; heavy vertical mutations belong in Workspace unless platform-elevated. |
| SoT | Global UI is almost always a **consumer** of P5–P12 / catalog owners — never a second ledger. |
| Permissions | Platform/global permission bag (D-10). Vertical-only codes must not unlock global-only CP endpoints (UX00-PER-004). |
| Mode framing | On flat URLs (D-03 provisional), chrome must say **Platform supervision** when `mode=global`. |
| Workspace relation | Offer “Enter workspace” when a row is vertical-bound; do not silently activate (CTX-001). |

---

## G1 — Ecosystem Overview

| Field | Specification |
|---|---|
| Mission | Orient platform operators: portfolio snapshot, critical alerts, entry to verticals. |
| Perimeter | Aggregated, non-authoritative health and counts. |
| Responsibilities | Render portfolio tiles; surface critical alert strip; CTAs to Verticals / Ops / Activate workspace. |
| Subdomains | Portfolio summary; alert highlights; quick switch. |
| Screens (shipped) | `/edge` |
| Actions | Navigate; open CMD; initiate workspace switch (shared API). |
| Permissions | Products/verticals read (as today); ops alert visibility gated. |
| Data | Aggregates from vertical list + alert feed — **not** billing/subscription SoT. |
| SoT | None for money/lifecycle; display-only composition. |
| Dependencies | Bootstrap; alert model (UX01-21). |
| Workspace relation | Primary gateway into mode transition. |
| Impl level | **Partial** — home exists; target dashboard density deferred. |

## G2 — Vertical Portfolio

| Field | Specification |
|---|---|
| Mission | Manage the set of verticals (products) as an ecosystem portfolio. |
| Perimeter | Vertical lifecycle, metadata, product linkage. |
| Responsibilities | List/create/update verticals; open studio; relate products. |
| Subdomains | Vertical directory; vertical detail; products under vertical. |
| Screens | `/edge/verticals`, `/edge/verticals/[id]`, `/edge/verticals/[id]/products` |
| Actions | CRUD (platform-authorized); Activate workspace for selected vertical. |
| Permissions | Vertical/catalog platform codes. |
| Data | Vertical + product entities. |
| SoT | Vertical / catalog services. |
| Dependencies | Catalog governance (G3). |
| Workspace relation | Activating a vertical enters Workspace for that perimeter. |
| Impl level | **Shipped** (studio). |

## G3 — Product Catalog Governance

| Field | Specification |
|---|---|
| Mission | Govern publishable catalog entities at ecosystem level. |
| Perimeter | Catalog entries, product definitions — not tenant config. |
| Responsibilities | Catalog browse/create/edit; governance of what workspaces may sell. |
| Screens | `/edge/catalog`, `/edge/catalog/new`, `/edge/catalog/[productId]` |
| Actions | Catalog mutations (platform). |
| SoT | Catalog services. |
| Workspace relation | Workspace **consumes** published offers; does not fork catalog SoT. |
| Impl level | **Shipped**. |

## G4 — Global Commercial Oversight

| Field | Specification |
|---|---|
| Mission | Supervise commercial packaging across verticals. |
| Perimeter | Plans/offers visibility; not a false Workspace twin without scope. |
| Responsibilities | Cross-vertical commercial browse; elevated platform edits only when authorized. |
| Screens | `/edge/commercial`, `/edge/commercial/plans/[id]` |
| View vs mutation | Default view; mutations require platform commercial authority **or** Workspace mode. |
| SoT | Commercial services (not Billing, not P5). |
| Risk | UX00-NAV-001 / IA-001 — same href historically in Workspace nav. **Forbidden** as unlabeled twin (D-08). |
| Impl level | **Shipped** module; **packaging gap**. |

## G5 — Global Customer & Account Oversight

| Field | Specification |
|---|---|
| Mission | Supervise acquisition and sales motion across verticals. |
| Screens | `/edge/sales`, `/edge/sales/opportunities/[id]`, `/edge/acquisition`, `/edge/marketing` |
| SoT | Sales / Acquisition (P10) / Marketing modules. |
| Workspace relation | Day-to-day pipeline work belongs in Workspace management framing. |
| Impl level | **Shipped** (thin modules / studios); journey E2E **NOT VERIFIED**. |

## G6 — Global Tenant Oversight

| Field | Specification |
|---|---|
| Mission | Cross-vertical tenant directory and supervision (P8). |
| Screens | `/edge/tenants`, `/edge/tenants/[id]` |
| Data / cache | React Query prefix `tm` — **must** isolate on switch (CTX-002 / UX01-17). |
| SoT | Tenant management. **Not** Tenant IAM (Business Backend). |
| Actions | Supervise; platform-elevated mutations; else enter workspace. |
| Impl level | **Shipped**. |

## G7 — Subscription Oversight

| Field | Specification |
|---|---|
| Mission | Cross-vertical supervision of subscription & contract lifecycle (P5). |
| Screens | `/edge/subscriptions`, `/edge/subscriptions/[id]` |
| SoT | **P5** — entitlements derive here; Billing and Provisioning consume signals. |
| Anti-pattern | Billing UI must not redefine subscription state. |
| Impl level | **Shipped**. |

## G8 — Billing & Financial Oversight

| Field | Specification |
|---|---|
| Mission | Cross-vertical financial supervision (P6). |
| Screens | `/edge/billing`, `/edge/billing/portal` |
| SoT | **P6** — financial truth. Revenue (G15) is consumer only. |
| Notes | UX-00 noted mixed cache keys with verticalId — key discipline required. |
| Impl level | **Shipped**. |

## G9 — Provisioning Oversight

| Field | Specification |
|---|---|
| Mission | Platform control plane for P7: capacity, workflows, infrastructure, requests, evidence. |
| Screens | Provisioning studios + modules per UX00-04 (registry, capacity, workflows, infrastructure, product-controls, provisioning-requests, onboarding, agents, certification, evidence, reconciliation, lifecycle, readiness, experience, configuration, keycloak). |
| Nav | **Cluster** under Provisioning parent (UX00-NAV-005). Keycloak is orphan today — register explicitly (NAV-008). |
| SoT | **P7**. |
| Workspace relation | Activation/readiness for active vertical also appears in Workspace nav. |
| Impl level | **Shipped** (broad); IA clustering **target**. |

## G10 — Platform Operations

| Field | Specification |
|---|---|
| Mission | Platform operational health, incidents entry, diagnostics (P9). |
| Screens | `/edge/operations` (+ `?alert=` deep links). |
| Permissions | Gate sidebar/CMD (PER-002 pattern). |
| SoT | P9 + runtime probes; redact infra URLs (RUN-001). |
| Impl level | **Shipped** thin module. |

## G11 — Business Backend Registry

| Field | Specification |
|---|---|
| Mission | Register and observe Business Backend instances. |
| Screens | `/edge/backends` |
| Security | Non-privileged UI never displays BB base URL (RUN-001 / D-09). |
| SoT | BB registry services. |
| Impl level | **Shipped**. |

## G12 — Platform Identity & Access

| Field | Specification |
|---|---|
| Mission | Platform administrators and access administration (P12). |
| Screens | `/edge/administrators`, `/edge/administrators/[id]` |
| Boundary | Edge admin ≠ Tenant IAM. |
| Impl level | **Shipped**. |

## G13 — Platform Security

| Field | Specification |
|---|---|
| Mission | Platform security posture. |
| Screens | `/edge/security` |
| Rule | Must **not** be linked from Workspace as an identical twin (NAV-001). Scoped workspace security is a separate destination or dual-mode page with explicit label. |
| Impl level | **Shipped** global page. |

## G14 — Compliance & Audit

| Field | Specification |
|---|---|
| Mission | Audit evidence and compliance trails. |
| Screens | `/edge/audit` (may accept `activeVerticalId` filter). |
| SoT | Audit services (P12). |
| Workspace relation | Scoped audit view allowed; not a fake second Security. |
| Impl level | **Shipped**. |

## G15 — Global Revenue Intelligence

| Field | Specification |
|---|---|
| Mission | Cross-vertical revenue analytics (P11). |
| Screens | `/edge/revenue` |
| SoT | **Consumer only** — feeds from P5/P6/P8. Never invoice/ledger authority. |
| Impl level | **Shipped** module. |

## Domains intentionally **not** created globally

| Candidate | Why not a Global domain |
|---|---|
| Tenant IAM / Biz Org | Owned by Business Backend (D-13). |
| Workspace memberships admin | Workspace Governance (UX01-08). |
| Duplicate “Workspace Commercial” global clone | Would duplicate SoT and worsen NAV-001. |
