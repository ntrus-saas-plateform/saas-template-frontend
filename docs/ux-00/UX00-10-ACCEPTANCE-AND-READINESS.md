# UX00-10 — Acceptance and Readiness for UX-01

## 1. UX-00 exit criteria checklist

| Criterion | Met? | Evidence |
|---|---|---|
| Real shell architecture documented | **Yes** | UX00-01 |
| Real routes inventoried | **Yes** | UX00-02 (59 pages) |
| Global / Workspace model verified | **Yes** | Confirmed *missing* as first-class IA |
| Functional responsibilities mapped | **Yes** | UX00-01 §6, UX00-09 |
| Nav duplications identified | **Yes** | UX00-03, UX00-08 |
| Context switch E2E analyzed | **Yes** (code path) | UX00-04 |
| Cache isolation risks evaluated | **Yes** | UX00-04 / CTX-002 |
| Permissions FE+BE examined | **Yes** | UX00-05 |
| Runtime semantics clarified | **Yes** | UX00-06 |
| Cross journeys documented | **Partial** | Spec journeys mapped; **not E2E-run** |
| Issues with evidence | **Yes** | UX00-08 |
| Recommendations respect domain borders | **Yes** | UX00-09 |
| Testable ACs | **Yes** | Per-issue ACs |
| P0/P1 resolution strategy | **Yes** | UX00-08 dependency graph |

**UX-00 documentation phase: COMPLETE for decision-making.**  
**Interactive / E2E verification: NOT COMPLETE** — must not be mistaken for production sign-off of runtime behavior.

## 2. Tests relevant to shell (exist — execution status)

| Test | Path | Executed this audit? |
|---|---|---|
| Runtime status lights | `components/edge/status/runtime-status.test.tsx` | **No** |
| Tenant management module | `edge-tenant-management-module.test.tsx` | **No** |
| Other edge module tests | various | **No** |

To claim green, run from `saas-template-frontend` e.g. vitest filter on `runtime-status` / edge shell — **not done here**.

## 3. Acceptance criteria for starting UX-01

UX-01 (restructure) may start only after product/architecture sign-off on:

1. **URL model** — flat session-scoped vs `/edge/workspaces/[id]/…`.  
2. **Global vs Workspace nav trees** — adopt UX00-09 matrix.  
3. **P0 fixes in scope of UX-01 wave 0** — CTX-001, CTX-002, RUN-001 at minimum before broad IA moves.  
4. **Single nav registry** mandate.  
5. **Cache key standard** including `verticalId` + invalidation policy.

## 4. Recommended correction waves

### Wave 0 — Safety (blockers)

- CTX-001 remove silent `[0]` activation  
- CTX-002 cache isolation (`tm` + unscoped keys)  
- RUN-001 redact BB URL  
- CTX-003 switch errors + shared pending  

### Wave 1 — Context correctness

- CTX-004 route compatibility  
- CTX-005 bootstrap field reconciliation  
- Unify command menu switch with switcher  

### Wave 2 — IA / navigation

- NAV registry  
- Split Global / Workspace chrome  
- Resolve Commercial/Security duplicates  
- Regroup Operations & Provisioning clusters  
- PER-001/002 gating  

### Wave 3 — Topbar / ops UX

- Typed notifications  
- Help/docs URL from config  
- Env label policy  
- Runtime legend  

### Wave 4 — Responsive / a11y

- Focus trap drawer  
- Skip link  
- Crumb/mobile path context  

## 5. Readiness decision

| Question | Answer |
|---|---|
| Is the diagnostic sufficient to plan UX-01? | **Yes** |
| Is the experience ready for a global visual redesign alone? | **No** |
| Are P0s understood with fix strategy? | **Yes** |
| Can UX-01 implement workspace IA without Wave 0? | **No — unsafe** |
| Residual risk | E2E journeys A–E not executed; module-level permission gaps may remain |

### Official readiness statement

> **UX-00 is ready for stakeholder validation.**  
> **UX-01 is not cleared to ship structural navigation changes until Wave 0 P0s are accepted into the plan and the Global/Workspace URL decision is recorded.**

## 6. Stakeholder validation prompts

1. Confirm vertical workspace is the full SaaS management environment (not catalog entry).  
2. Confirm which Platform routes remain global supervision forever.  
3. Confirm whether `/edge/workspaces/[verticalId]` URLs are in scope for UX-01.  
4. Accept P0 issue list and Wave 0 sequencing.  
5. Assign owners for backend DTO redaction (RUN-001) vs frontend-only masking.
