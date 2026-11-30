# UX00-27 — UX-01 Readiness Report

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console` (ntrus-saas-plateform).  
> **Date:** 2026-11-23

## A. État général

| Dimension | Assessment |
|---|---|
| Shell architecture | Solid composition; mixed Global/Workspace responsibilities |
| Global / Workspace coherence | **Weak** — CP session exists; FE IA does not |
| Navigation | Dense, duplicated Commercial/Security, permission holes |
| Context switching | Server OK; UI/cache incomplete |
| Security | Token handling good; URL leak + cache + over-affordance |
| Runtime | Useful lights; semantic/privacy issues |
| Responsive / a11y | Markup patterns OK; device pass **NOT VERIFIED** |
| Functional coverage | Broad Platform modules; workspace packaging incomplete |

## B. Findings

| Metric | Value |
|---|---|
| Total | **37** |
| P0 | **3** |
| P1 | **9** |
| P2 | **12** |
| P3 | **8** |
| P4 | **5** |
| Confirmed (core P0/P1) | Yes — code evidence |
| Partially confirmed | Journeys coupling, some module perms |
| Not verified | Device a11y, live E2E journeys 01–07 |

## C. Top risks

1. **Cross-vertical UI data** after switch (UX00-CTX-002)  
2. **Wrong active vertical** via silent fallback (UX00-CTX-001)  
3. **Internal BB URL disclosure** (UX00-RUN-001)

## D. Corrections structurantes (dependency order)

1. Wave 0 safety: CTX-001, CTX-002, RUN-001  
2. Switch atomicity + errors + route policy (CTX-003/004) + PER-004  
3. Nav registry + Global/Workspace split + PER-001/002 + NAV dupes  
4. Topbar notifications/help/env + runtime semantics  
5. A11y/responsive polish  

## E. Architecture cible

See UX00-25: Global vs Workspace modes, nav registry, scoped queries, domain SoT respect, Vertical=Product perimeter.

## F. Decision

# READY WITH CONDITIONS

**Conditions (verifiable):**

1. Stakeholders accept UX00-22 issue register and Wave 0 as mandatory before IA moves.  
2. URL model decision recorded (flat session vs `/edge/workspaces/[verticalId]`).  
3. No UX-01 “done” claim on visual polish alone.  
4. Residual acknowledged: live E2E journeys NOT VERIFIED in this pass.  

**Do not start UX-01 implementation as part of this audit.**

## Tests executed this audit

| Command | Repo | Result |
|---|---|---|
| `pnpm exec vitest run components/edge/status/runtime-status.test.tsx` | frontend | **6 passed** / 1 file |

Lint/typecheck/full e2e/lab: **not run** (scope/time); would be NOT VERIFIED if claimed green.
