# UX-00 Technical / UX Audit Results

**Date:** 2026-11-23  
**Repos:** `saas-template-frontend` (+ BE guards where relevant)  
**Branch:** `feature/console`  
**Mode:** Inspect → remediate (this pass continues prior Wave remediations)

## Architecture discovered

- Next.js App Router under `app/(edge-console)/`
- Shell: `EdgeShell` + `EdgeTopBar` + registry-driven sidebar/CMD
- Context: `EdgePlatformProvider` (bootstrap, switch, exit, cache eviction)
- Permissions: FE presentation gates; BE authoritative
- Status: `runtime-status` poll (URL redacted; pause when hidden)

## Findings (this verification pass)

| ID | Sev | Domain | Status | Evidence |
|---|---|---|---|---|
| CTX-001 silent `[0]` | P0 | Context | **Mitigated** | `resolveConfirmedVerticalId`; portfolio no longer uses `workspaces[0]` |
| CTX-002 cache isolation | P0 | Context | **Mitigated** | `removeQueries` edge+tm on switch/exit |
| RUN-001 BB URL leak | P0 | Security | **Mitigated** | FE tooltips + BE DTO `url: null` |
| NAV-001 false twins | P1 | IA | **Mitigated this pass** | Workspace mode hides Platform items with same href |
| NAV-003 dual mode | P1 | IA | **Mitigated** | `chromeMode` + banner + switcher Platform/Global |
| NAV-004 Ops under Tenants | P2 | IA | **Mitigated** | Ops not under Tenants; Provisioning Ops in Provisioning |
| NAV-005 Provisioning sprawl | P2 | IA | **Mitigated this pass** | Split into 3 groups |
| CTX-003/004 switch | P1 | Context | **Mitigated** | pending/error + route policy + prefixed deep-link resolve |
| PER-001/002 gates | P1 | Security | **Mitigated** | Registry permissions on nav/CMD/Create |
| TOP-001 alerts | P1 | Ops | **Mitigated** | Typed `?incident=` / `?alert=` |
| A11Y drawer/skip | P2 | A11y | **Mitigated** | Focus trap + skip link |
| Error boundary | P2 | Reliability | **Added this pass** | `app/(edge-console)/error.tsx` |
| Markets/Verticals IA | P2 | IA | **Mitigated this pass** | Moved to “Portfolio & backends” |
| Workspaces OptionalGuard | — | BE | **By design absent** | switch/bootstrap must not require session; active/renew use WorkspaceGuard |
| Device a11y / E2E | P2 | Verify | **NOT VERIFIED** | No live browser pass this run |
| Full URL migration | P3 | IA | Deferred | Phased aliases only (D-03) |

## Hypotheses (mandate §5) — disposition

1. Duplicate Global/Workspace destinations — **CONFIRMED**, fixed via href dedupe in workspace mode.  
2. Provisioning too flat — **CONFIRMED**, clustered into 3 groups.  
3. Operations under Tenants — **already fixed** earlier; verified absent.  
4. Markets/Verticals/BB placement — **CONFIRMED**, regrouped under Portfolio & backends.  
5. Workspace nav without valid workspace — **already fixed** (requires `chromeMode=workspace`).  
6–7. Switch errors / CMD — **already fixed**; verified provider + CMD exit/switch paths.  
8–9. Runtime observers / URL — **already fixed**; poll pauses when hidden.  
10. Alert destinations — **already fixed** via deep-link helper.  
11. Breadcrumbs — **partial**; labels expanded; UUID still “Detail”.  
12. Mobile focus — **already fixed** (trap + Esc + overflow).
