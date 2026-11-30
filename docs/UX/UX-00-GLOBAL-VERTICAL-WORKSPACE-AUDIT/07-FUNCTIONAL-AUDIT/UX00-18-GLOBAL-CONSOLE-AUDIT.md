# UX00-18 — Global Console Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Definition (mandate)

Global Console = ecosystem governance, cross-vertical supervision, platform security, consolidated commercial/financial/ops views.

## Reality check

**CONFIRMED:** There is no distinct “Global mode” chrome. The same shell always shows Platform/Tenants/Provisioning/Governance plus optional Workspace section. Active vertical may still filter many “Platform” pages.

| Rubric | Business role | Data scope | Authority | Global role today | Workspace equivalent | Duplication risk | Class |
|---|---|---|---|---|---|---|---|
| Ecosystem overview | Portfolio health | Cross-vertical | Read/supervise | `/edge` Portfolio | Workspace Overview stub | Low | CONFIRMED |
| Vertical catalog/studio | Manage verticals | Platform | Create/lifecycle | `/edge/verticals` | — | Low | CONFIRMED |
| Vertical management | Govern product perimeter | Platform | Lifecycle | Studio detail | Enter workspace action | Medium | CONFIRMED |
| Tenants cross-vertical | Supervise P8 | All / filtered | Read+ops | `/edge/tenants` | Same route + vertical filter | **High** | CONFIRMED |
| Subscriptions supervision | P5 rollup | All / filtered | Read+ops | `/edge/subscriptions` | Same | **High** | CONFIRMED |
| Billing supervision | P6 rollup | Mixed keys | Finance ops | `/edge/billing` | Same | **High** | CONFIRMED |
| Provisioning ops | P7 control plane | Platform | Ops | Provisioning nav + requests | Tenant-scoped modules | Medium | CONFIRMED |
| Business backends | Registry | Platform | Manage | `/edge/backends` | Product bindings | Low | CONFIRMED |
| Service health | P9 | Platform (+ optional vertical) | Observe | Ops + BB chip | RuntimeStatusDot | Medium semantics | CONFIRMED |
| Governance/security | P12 | Platform | Admin | Governance group | Workspace→same Security URL | **High** | CONFIRMED |
| Internal admins | P12 | Platform | IAM Edge | `/edge/administrators` | — | Low | CONFIRMED |
| Audit/compliance | P12 | Hybrid verticalId | Read | `/edge/audit` | — | Medium | CONFIRMED |
| Cross-vertical analytics | P11 | Platform | Read | `/edge/revenue` | Same | Medium | CONFIRMED |

## Finding

Global Console capabilities largely **exist as routes**, but they are **not packaged as a Global mode** and often **share mutation surfaces** with vertical work — violating the “supervision ≠ second SoT” principle at the IA layer (data SoT remains CP domains).
