# UX01-28 — Implementation Dependencies

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Frontend

| Dependency | Need |
|---|---|
| Nav/Action registry completion | Schema UX01-10; mode-aware groups |
| Context provider state machine | UX01-16 |
| Cache key verticalId discipline | UX01-17 |
| Route compatibility helper | UX01-18 |
| Dual-mode chrome | D-01 |
| Typed notifications | D-11 |
| Responsive drawer a11y | UX01-25/26 |
| Tests | Switch isolation, permission filters, redaction |

## Backend / BFF

| Dependency | Need |
|---|---|
| Bootstrap activeVerticalId clarity | CTX-005 |
| Workspace switch + revoke | Already largely OK per UX-00 |
| Runtime DTO without BB URL | RUN-001 (mitigated — keep contract) |
| OptionalWorkspaceGuard matrix | PER-004 residual |
| Alert payloads with href/type | TOP-001 |
| Audit events for switch | P12 |

## Product / Design

| Dependency | Need |
|---|---|
| URL model decision D-03 | Before large route migration |
| Copy for Global vs Workspace | Mode honesty |
| Status legend content | RUN-002/004 |

## Explicit non-dependencies for UX-01

No new endpoints invented here. UX-02 implements against existing + agreed gaps above.

