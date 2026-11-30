# UX01-29 — UX-02 Readiness Report

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Decision

# READY WITH CONDITIONS

UX-01 design pack is complete enough to start **UX-02 implementation planning**, subject to conditions below.  
**Do not treat UX-01 as visual polish done. Do not skip conditions.**

## Conditions

1. **D-03 URL model** — **ACCEPTED (phased)** in code: flat routes SoT + `/edge/workspaces/[verticalId]/…` aliases.  
2. **P0/P1 contracts** from UX-00 remain mandatory in UX-02 scope (even if partially mitigated in code).  
3. **OptionalWorkspaceGuard** applied on hybrid domain controllers including catalog/verticals/memberships; global-only (security/admins/authz) remain without.  
4. Residual **NOT VERIFIED** device a11y + live journeys acknowledged in UX-02 test plan.  
5. UX-02 must not invent Tenant IAM in Edge.  
6. No claim of full Workspace feature build — packaging + shell + context first.

## Unresolved UX-00 items (architecture-aware)

| Item | State entering UX-02 |
|---|---|
| CTX-001/002/003 + RUN-001 | Contracts ACCEPTED; code mitigations may exist — verify with tests |
| CTX-004 route policy | Specified; ensure complete matrix |
| NAV-001/003 dual mode | Specified; implement chrome |
| PER-004 guard matrix | PROVISIONAL |
| TOP-001 typed alerts | Specified; may need API fields |
| Device a11y / E2E | NOT VERIFIED |
| URL prefix migration | OPEN |

## Recommended UX-02 entry order

1. Lock D-03 decision.  
2. Harden context state machine + tests (isolation, atomicity, recovery).  
3. Complete registry-driven dual-mode nav + permission filters.  
4. Typed notifications + status semantics.  
5. Responsive/a11y verification.  
6. Only then deeper IA packaging / optional prefixed routes.

## What UX-01 delivered

Full tree README + UX01-MANDATE … UX01-29 as specified in the mandate.

