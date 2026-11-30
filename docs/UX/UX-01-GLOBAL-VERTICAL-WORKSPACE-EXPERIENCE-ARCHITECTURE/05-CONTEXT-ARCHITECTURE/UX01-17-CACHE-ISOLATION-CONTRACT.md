# UX01-17 — Cache Isolation Contract

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-CTX-002, UX00-10.  
> **Date:** 2026-11-23

## Problem statement

On workspace switch, invalidating only `["edge"]` left Tenant Management queries under `["tm", …]` and any edge keys lacking `verticalId` eligible to render foreign-vertical rows (UX00-CTX-002).

## Normative contract

### C1 — Eviction on context change

On successful switch **and** on revoke/exit to Global, the client **must**:

1. `removeQueries` for namespaces: `edge`, `tm`, and any future workspace prefix (`ws`, …).  
2. Not rely on `staleTime` / `invalidateQueries` alone for cross-vertical safety.  
3. Clear switch-related status caches that could show the wrong vertical as confirmed.

### C2 — Key shape

| Query kind | Required key parts |
|---|---|
| Workspace-scoped list/detail | `verticalId` (confirmed) |
| Tenant module | `tm` + `verticalId` (or equivalent scope) |
| Global supervision | explicit `scope: "global"` — never silently default to a vertical |
| Hybrid pages | discriminator: `scope` + optional `verticalId` |

### C3 — In-flight requests

| Case | Behavior |
|---|---|
| Response for vertical A arrives after B confirmed | Discard; do not write into B UI |
| Mutation started under A while switching to B | Block new mutations in pending; abort or ignore stale mutations for A after B |

Preferred implementation: verticalId in queryKey so React Query naturally partitions; plus removeQueries for defense in depth.

### C4 — Render gate

Workspace views may render list data only when `row.verticalId === confirmedActiveVerticalId` **or** the query is proven scoped. Global views must not pretend to be workspace-scoped.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-C1 | After A→B, no A-scoped TM/edge rows visible in workspace views. |
| AC-C2 | Automated test covers switch with seeded A cache → empty before B fetch. |
| AC-C3 | Revoke to Global clears workspace-scoped caches. |

## Baseline note

Post-UX-00 FE may already `removeQueries` for `edge` + `tm`. Architecture still requires **C2 key discipline**; eviction without namespacing is necessary but not sufficient.
