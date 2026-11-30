# UX00-24 — Dependency Register

> **Date:** 2026-11-23

## Technical dependencies for UX-01

| Dependency | Owner | Blocks |
|---|---|---|
| BFF bootstrap + workspace cookie | Frontend BFF | Context chrome |
| SwitchWorkspaceUseCase + membership rules | Backend Edge | Switcher |
| effective-permissions(+verticalId) | Backend authz | FE nav gating |
| EdgeAuthGuard vs WorkspaceGuard semantics | Backend | PER-004 fixes |
| React Query key convention | Frontend | CTX-002 |
| Runtime-status DTO shape | Backend platform | RUN-001 |
| Nav/command/breadcrumb registry | Frontend | NAV/PER consistency |
| URL model decision | Product/Architecture | Route migration |
| Env/docs URL config | Frontend ops | TOP-002/003 |

## Correction wave dependencies

Wave0 (P0) → Wave1 (atomic switch/routes) → Wave2 (IA registry) → Wave3 (topbar/runtime) → Wave4 (a11y).  
Do not start Wave2 IA packaging before Wave0 cache/context safety.
