# UX-01 — Global & Vertical Workspace Experience Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Purpose

Transform verified UX-00 findings into a coherent, complete, evolvable, and secure **target UX architecture** for Okapi Edge:

- **Global Console** — ecosystem / portfolio / cross-vertical supervision / platform ops & governance  
- **Vertical Workspace** — SaaS management environment per vertical (Vertical = Product = Workspace perimeter)

This phase is **design and specification only**. It does **not** implement UI, APIs, or routes.

## Prerequisites consumed

| Source | Use in UX-01 |
|---|---|
| UX00-22 Issue Register (37: P0×3, P1×9…) | Mandatory inputs; none ignored |
| UX00-25 Target IA Recommendations | Mode A/B, URL decision, context principles |
| UX00-27 Readiness (READY WITH CONDITIONS) | Conditions tracked in Decision Register |
| UX00-03 Domain Ownership | SoT boundaries P5–P12 |
| UX00-04 Route Inventory (59 pages) | Distinguish current vs proposed routes |
| UX00-18/19/21 Functional audits | Existing / partial / absent packaging |
| Post-UX-00 remediations | Mitigated ≠ architecturally closed |

## Document map

| Folder | Contents |
|---|---|
| `00-GOVERNANCE/` | Mandate, design principles, decision register |
| `01-EXPERIENCE-STRATEGY/` | Principles, roles/goals, interaction model |
| `02-GLOBAL-CONSOLE/` | Global IA, domain responsibilities, navigation |
| `03-VERTICAL-WORKSPACE/` | Workspace IA, domain responsibilities, navigation |
| `04-NAVIGATION-ARCHITECTURE/` | Route registry, sidebar, topbar, command, crumbs |
| `05-CONTEXT-ARCHITECTURE/` | Context model, state machine, cache, recovery |
| `06-INTERACTION-ARCHITECTURE/` | Actions, cross-domain workflows, notifications |
| `07-OPERATIONS/` | Operational UX, status semantics, incidents |
| `08-RESPONSIVE/` | Responsive shell, accessibility |
| `09-READINESS/` | Validation, dependencies, UX-02 readiness |

## Architectural invariants (non-negotiable)

1. **Vertical = Product = Workspace perimeter**  
2. **Workspace ≠ Tenant** — a tenant belongs to one vertical  
3. **Business Backend owns business logic + Tenant IAM** — Edge does not duplicate Tenant IAM UX  
4. **Domain SoT:** P5 Subscription/Contract · P6 Billing · P7 Provisioning · P8 Tenant · P9 Ops · P10 Acquisition · P11 Revenue (read) · P12 Governance/Security  
5. **Global = supervision / portfolio / platform**; **Workspace = vertical management**  
6. **Consumer domains never become SoT for owner domains**

## Claim classes

| Class | Meaning |
|---|---|
| **CONFIRMED (UX-00)** | Verified in audit evidence |
| **MITIGATED (post-UX-00)** | Code remediations landed after audit; architecture still owns the contract |
| **TARGET** | UX-01 design decision |
| **PROVISIONAL** | Depends on human validation or incomplete UX-00 evidence |
| **NOT VERIFIED** | Device E2E / lab journeys still open from UX-00 |

## Explicit non-goals

- Do not start UX-02  
- Do not modify application code from this folder  
- Do not invent endpoints or claim unimplemented routes as shipped  
- Do not invent personas beyond documented / code-backed roles  

## How to use

1. Product + Eng read `00-GOVERNANCE/` and Decision Register first.  
2. Designers use Experience Strategy + IA + Responsive.  
3. Frontend uses Navigation + Context + Action contracts.  
4. Backend validates Implementation Dependencies (guards, DTO redaction, session).  
5. UX-02 starts only after UX01-29 readiness gates.

