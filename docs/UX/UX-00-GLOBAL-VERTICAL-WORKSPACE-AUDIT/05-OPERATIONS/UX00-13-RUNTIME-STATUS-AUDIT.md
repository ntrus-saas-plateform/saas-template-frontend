# UX00-13 — Runtime Status Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Endpoints (CONFIRMED)

| Layer | Path | Authz |
|---|---|---|
| FE | `edgeApi.getRuntimeStatus()` → `/api/edge-backend/platform/runtime-status` | — |
| CP | `GET /api/v1/edge/platform/runtime-status` | `workspace:read`; Auth+Permission guards only (no workspace guard) |

Evidence: `[frontend] runtime-status.tsx:L21-L28`, `[backend] runtime-status.controller.ts`.

## What is measured (CONFIRMED)

Backend use-case probes:

1. BB `GET /control/v1/health` (transport + body status UP/DEGRADED/…)  
2. Per vertical: provisioned tenant refs → `GET /control/v1/tenants/:id/state` (HTTP 200 ⇒ reachable)

UI collapses to unknown / reachable boolean + labels.

## Semantic separation (mandate)

| Concept | Represented? | Class |
|---|---|---|
| Service availability | Partial (BB status enum) | CONFIRMED |
| Network connectivity | Implicit in reachable | CONFIRMED |
| Application health | Only if health body DEGRADED | PARTIAL |
| Readiness | No — other routes | CONFIRMED separate |
| Provisioning status | No | CONFIRMED |
| Workspace status | Lifecycle dot ≠ runtime dot | CONFIRMED mix risk |
| Tenant status | Uses tenantRef for probe; not tenant lifecycle UI | PARTIAL |
| Commercial status | No | CONFIRMED |

## Privacy

**CONFIRMED:** `bb.url` in tooltip (`runtime-status.tsx:L104-L113`) → UX00-RUN-001.

## Performance

| Topic | Finding | Class |
|---|---|---|
| Query key | `["edge","runtime-status"]` shared | CONFIRMED |
| Poll | 10s; staleTime 5s; retry false | CONFIRMED |
| Background pause | Not explicitly disabled | PARTIAL |
| N dots | Multiple observers, one network query | CONFIRMED (RQ share) |
| Shell block | Does not block AuthGate | CONFIRMED |

## Tests executed

```
pnpm exec vitest run components/edge/status/runtime-status.test.tsx
→ Test Files 1 passed · Tests 6 passed
```

**CONFIRMED** unit behavior for UP/DOWN/unknown lights.
