# UX00-25 — Target IA Recommendations

> **Classification:** RECOMMENDATION (not claiming current existence).  
> **Date:** 2026-11-23

## Invariants preserved

Vertical = Product = workspace perimeter · Workspace ≠ Tenant · P5–P12 SoT · Global = supervision · Edge ≠ Tenant IAM.

## Mode A — Global Console

Enter with no workspace session **or** explicit “Platform / Global”.  
Nav: Portfolio, Verticals studio, Cross-vertical supervision (tenants/subs/billing read), Provisioning control plane (clustered), Governance, Platform operations.

## Mode B — Vertical Workspace

Enter only after confirmed `workspace:switch`.  
Nav: Overview, Customers & Sales, Plans/Pricing, Acquisition, Tenants, Subscriptions, Billing, Provisioning & activation, Product & runtime, Revenue, Admin/Security/Audit **scoped**.

**Remove false duplicates:** Workspace must not link to identical global Security/Commercial URLs unless those pages gain workspace mode + scoped data.

## URL decision (required before UX-01)

| Option | Pros | Cons |
|---|---|---|
| Flat `/edge/...` + session | Less migration | Weak shareable context |
| `/edge/workspaces/[verticalId]/...` for management | Explicit deep links | Large migration |

## Context principles

1. Explicit activation — no silent `[0]`  
2. Server session sole authority  
3. UI transition state until bootstrap confirms  
4. Cache eviction by vertical id  
5. Route compatibility table  
6. Single switch API for switcher + CMD  
7. Visible errors + rollback to last confirmed  

## Shell changes

Nav registry · mode-aware switcher · CMD from registry · typed notifications · env/docs from config · runtime labels + redact infra · provider `contextSwitchStatus` + scoped query helpers.
