# UX01-01 — Experience Strategy

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Vision

Okapi Edge is the **control plane** for the SaaS ecosystem: operators supervise the portfolio globally and manage each vertical as a complete SaaS product workspace — without confusing tenants, workspaces, or Business Backend IAM.

## Strategic goals

1. Make **Global vs Workspace** mentally modelable in <3 seconds (chrome + switcher).  
2. Make **active vertical** always explicit and trustworthy.  
3. Package existing domain modules into an honest IA (exist / partial / absent).  
4. Keep cross-vertical mistakes structurally hard (context + cache + route policy).  
5. Keep operational signals scoped, labeled, and non-leaky.

## Experience principles (operationalized)

See UX01-DESIGN-PRINCIPLES. Priority order when principles conflict:

1. Security / isolation (P1, P5, P6, P9)  
2. Honesty of mode and affordance (P2, P7, P8)  
3. Operational efficiency (P3, P10)  
4. Polish (P11 residual, motion)

## Core workflows (target)

| ID | Workflow | Mode | Primary domains |
|---|---|---|---|
| W01 | Bootstrap & enter Global | Global | Portfolio |
| W02 | Activate workspace | Transition | Context |
| W03 | Supervise cross-vertical health | Global | Ops, Tenants, Billing (read) |
| W04 | Manage tenants in vertical | Workspace | P8 |
| W05 | Manage subscriptions / contracts | Workspace | P5 |
| W06 | Billing operations | Workspace (+ Global oversight) | P6 |
| W07 | Provision & activate | Workspace / Global CP | P7 |
| W08 | Acquisition → commercial → subscribe | Workspace | P10 → Commercial → P5 |
| W09 | Incident triage | Either | P9 |
| W10 | Governance / audit | Global (+ scoped audit) | P12 |

Journey live verification: **NOT VERIFIED** in UX-00 (residual).

## Information hierarchy

Mode → Vertical (if any) → Domain → List → Detail → Evidence/Action.

## Navigation philosophy

- **Registry-driven**, permission-filtered, mode-filtered.  
- Prefer fewer top-level groups; cluster Provisioning (UX00-NAV-005).  
- Active matching is exact/segment-aware — not naïve prefix (UX00-NAV-002).  

## Interaction consistency

- Same Create entries in Topbar and CMD.  
- Same switch path for Switcher and CMD.  
- Destructive / irreversible actions require confirmation + audit flag.  

## Operational density

Desktop: multi-column tables, sticky filters, dense status chips.  
Laptop: same with collapsed secondary groups.  
Tablet/Mobile: drawer nav; primary lists; detail as full screen.

## Accessibility principles

Shell-owned: skip, focus trap, labels, keyboard CMD (documented shortcuts), reduced-motion respect for non-essential motion.

