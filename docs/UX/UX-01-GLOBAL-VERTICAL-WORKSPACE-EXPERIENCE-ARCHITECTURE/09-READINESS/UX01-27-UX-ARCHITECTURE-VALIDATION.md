# UX01-27 — UX Architecture Validation

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Mapping decisions → UX-00

| Decision | UX-00 | Impact | Deps | Risks | AC summary |
|---|---|---|---|---|---|
| D-01 Dual mode | NAV-003 | Chrome rewrite | Registry | Hybrid leftover | Mode nameable |
| D-03 URL | IA-003, UX00-27 | Routing | Migration | Break bookmarks | Human choice recorded |
| D-04 No silent [0] | CTX-001 | Trust | Bootstrap | Regress | Empty state |
| D-05 Cache | CTX-002 | Isolation | RQ keys | Partial keys | No A rows after B |
| D-06 Compat | CTX-004 | Deep links | Registry | Wrong redirect | Policy enforced |
| D-07 Registry | IA-002, PER-001/2 | Affordance | FE module | Drift | Single source |
| D-08 No false twins | NAV-001 | IA honesty | Page dual-mode | Relapse | No twin href |
| D-09 Redaction | RUN-001 | Security | BE DTO | Leak regress | No URL in UI |
| D-10 Perm bags | PER-004 | Authz UX | Guards | FE/BE skew | Documented bags |
| D-11 Typed alerts | TOP-001 | Ops UX | Alert API | Fallback spam | Typed hrefs |
| D-12 Packaging | UX00-21 | IA | Modules | Overclaim features | Exist/partial/absent labeled |
| D-13 No Tenant IAM | UX00-03 | Boundary | BB | Scope creep | No IAM screens |

## Contradictions / tensions (not hidden)

1. **Flat routes vs Workspace IA:** same paths serve two modes until D-03 resolved — mitigated by chrome framing, not eliminated.  
2. **Post-UX-00 mitigations vs Open register:** UX00-22 may still say “Open” while code mitigated — UX-01 treats **contracts** as ACCEPTED regardless; evidence refresh is UX-02/ops task.  
3. **E2E NOT VERIFIED:** architecture cannot claim journey proof.  

## Human validation required

See Decision Register: D-03, D-10, dual-mode-on-flat strategy, residual E2E acceptance.

