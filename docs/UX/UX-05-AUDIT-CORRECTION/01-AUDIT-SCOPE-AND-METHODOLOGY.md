# 01 — Audit Scope and Methodology

## Prompt

**Prompt ID:** 85006 — UX-05-AUDIT Cross-Workspace Workflow Orchestration  
**Date:** 2026-11-23  
**Branch:** `feature/console` (FE + BE)

## Repositories

| Repo | Path |
|------|------|
| Frontend | `e:\whatif\saas-template-frontend` |
| Backend | `e:\whatif\saas-templates-backend` |

Dirty trees preserved — no discard of unrelated user work.

## Scope

Complete evidence-based audit and remediation of UX-05 Work Hub (`/edge/work`) and related BE dual-mode / AuthZ contracts:

- Workflow / Journeys / Action / Approval / Activity / Notification / Exception centers
- Cross-workspace isolation (Vertical = Product = Workspace ≠ Tenant)
- API integration, SoD, recovery mutations
- Tests, typecheck, build evidence

## Methodology

1. Git discovery + inventory of actual files  
2. Code inspection FE ↔ BE (not docs-only)  
3. Classify P0–P3 findings with evidence  
4. Remediate P0/P1 in authorized repos  
5. Expand automated tests (UX05-T*)  
6. Document post-remediation state in this pack  

## Constraints

- No parallel shell / design system / workflow engine  
- No invented APIs or fake business success  
- Domain ownership P5–P12 preserved  
- Unavailable ≠ 0  
- Frontend permission gates are UX only; BE AuthZ is authoritative  

## Evidence collection

- Source inspection of Work Hub, `edge.ts`, ops/workflow/subscription/TM controllers & repos  
- Vitest targeted + isolation tests  
- `tsc` FE/BE  
- Git status / diff of remediations  

## Finalize

UX-05-AUDIT **locked** 2026-11-23 — verdict `11` **PASS WITH REMAINING GAPS** (P0/P1 = 0). See `09` for validation evidence; residuals only in `10`.
