# UX01-06 — Global Navigation

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Target Global sidebar groups

| Group | Items (logical) | Notes |
|---|---|---|
| Overview | Portfolio | `/edge` |
| Portfolio | Verticals, Catalog | Studio |
| Commercial oversight | Commercial, Sales, Marketing, Acquisition | Supervision framing |
| Lifecycle oversight | Tenants, Subscriptions, Billing | Cross-vertical |
| Provisioning | Clustered: Requests, Workflows, Capacity, Infra, Controls, Evidence… | Fix NAV-005 sprawl |
| Intelligence | Revenue, Readiness (market) | Read-oriented |
| Platform | Operations, Backends, Markets | |
| Governance | Administrators, Security, Audit | Global only |

## Switcher in Global mode

- List verticals + explicit **Platform / Global** row.  
- Selecting a vertical **initiates switch** (does not silently set active).  
- Lifecycle/runtime dots labeled (RUN-002).

## Command Menu (Global)

Filter registry where `scope=global` OR `scope=both` + permissions.  
Include “Switch to workspace…” actions.

## Active matching

Exact path or registered `activeMatch` strategy — avoid prefix collisions (NAV-002).

## Current vs target

| Aspect | Current (post-remediation seed) | Target |
|---|---|---|
| Registry | `nav-registry.ts` exists | Full mode-aware groups + clustering |
| Chrome mode | Partial | Explicit Global mode title + groups |
| False twins | Reduced vs UX-00 | Forbidden |

