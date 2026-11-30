# UX01-04 — Global Console Information Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Mission

The Global Console is the **ecosystem management environment**: portfolio, cross-vertical oversight, platform operations, security, and governance.

## Mode entry

- No confirmed active workspace, **or** explicit “Platform / Global” selection in switcher.  
- Chrome title communicates Platform / Global (not a vertical name).

## Domain map (target)

| # | Domain | Mission | Primary surfaces (current paths where they exist) |
|---|---|---|---|
| G1 | Ecosystem Overview | Portfolio health snapshot | `/edge` |
| G2 | Vertical Portfolio | Vertical lifecycle & studio | `/edge/verticals`, `/edge/verticals/[id]` |
| G3 | Product Catalog Governance | Catalog / products governance | `/edge/catalog`… |
| G4 | Global Commercial Oversight | Cross-vertical commercial supervision | `/edge/commercial` (supervision framing) |
| G5 | Global Customer & Account Oversight | Cross-vertical sales/acquisition read | `/edge/sales`, `/edge/acquisition` |
| G6 | Global Tenant Oversight | Cross-vertical tenant directory | `/edge/tenants` |
| G7 | Subscription Oversight | Cross-vertical P5 supervision | `/edge/subscriptions` |
| G8 | Billing & Financial Oversight | Cross-vertical P6 supervision | `/edge/billing` |
| G9 | Provisioning Oversight | P7 control-plane clustering | `/edge/provisioning-*`, capacity, workflows… |
| G10 | Platform Operations | P9 platform ops | `/edge/operations` |
| G11 | Business Backend Registry | BB registry | `/edge/backends` |
| G12 | Platform Identity & Access | Administrators | `/edge/administrators` |
| G13 | Platform Security | Security posture | `/edge/security` |
| G14 | Compliance & Audit | Audit trails | `/edge/audit` |
| G15 | Global Revenue Intelligence | P11 cross-vertical analytics | `/edge/revenue` |

## What Global is **not**

- Not a duplicate management desk for every vertical concern with false Workspace twins.  
- Not Tenant IAM.  
- Not the place to silently mutate a vertical without platform authority + audit.

## Supervision vs management

When the same App Router path serves both modes (flat URL world — D-03), UX must:

1. Banner or chrome indicating **Platform supervision** vs **Workspace management**.  
2. Filters default: Global = all verticals (permissioned); Workspace = active vertical only.  
3. Mutations that are vertical-owned require workspace mode **or** explicit elevated platform action.

## Implementation level (from UX-00)

Most G-domains **exist as Platform routes** (CONFIRMED). Gap is **packaging / mode honesty**, not greenfield pages (UX00-21).

