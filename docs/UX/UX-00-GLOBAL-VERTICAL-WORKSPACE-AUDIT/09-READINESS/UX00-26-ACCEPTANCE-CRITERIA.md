# UX00-26 — Acceptance Criteria

> Criteria to accept UX-00 as complete and to gate UX-01 start.  
> **Date:** 2026-11-23

## UX-00 complete when

| Criterion | Met? |
|---|---|
| Shell architecture documented with citations | Yes |
| Routes inventoried (59) | Yes |
| Global/Workspace model verified (gap confirmed) | Yes |
| Context switch FE+BE traced | Yes |
| Cache isolation evaluated | Yes |
| Permissions FE+BE examined | Yes |
| Runtime semantics documented | Yes |
| Journeys documented with status | Yes |
| Issue register with evidence | Yes |
| Readiness decision recorded | Yes |
| Device E2E journeys executed | **No** — residual NOT VERIFIED |

## UX-01 may start when

1. Wave 0 P0s accepted into plan (CTX-001, CTX-002, RUN-001).  
2. URL model decision recorded.  
3. Global vs Workspace nav trees accepted (UX00-25).  
4. Cache key standard agreed.  
5. Stakeholders sign READY WITH CONDITIONS.

## Sample ACs for Wave 0

- No inferred `workspaces[0]` for active context or writes.  
- After switch A→B, no A-scoped `tm`/`edge` results rendered.  
- BB base URL not visible to non-privileged users in UI.
