# UX00-01 — Existing Architecture

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** `saas-template-frontend` & `saas-templates-backend` @ `feature/console`.  
> **Date:** 2026-11-23

## Repo discovery (CONFIRMED)

| Item | Frontend | Backend |
|---|---|---|
| Remote | github.com/ntrus-saas-plateform/saas-template-frontend | …/saas-templates-backend |
| Branch | feature/console | feature/console |
| Dirty at audit start | 49 porcelain | 22 porcelain |
| Stack | Next 16.3.4, React 19.2.8, RQ 5, Vitest 5, pnpm 11 | NestJS platform, Vitest |

Root `e:\whatif` has **no** git. Packages are separate repos. **Branch not changed** by this audit.

## Verdict

Single Edge Admin shell serves platform governance and vertical-scoped work. CP workspace sessions are real; FE IA does not expose a first-class Global vs Workspace mode.

## Shell composition (CONFIRMED)

```
app/(edge-console)/layout.tsx
  EdgeSessionProvider
    EdgePlatformProvider
      EdgeAuthGate
        EdgeShell
          aside EdgeSidebarNav (inline — NOT FOUND edge-sidebar-nav.tsx file)
          EdgeTopBar → Switcher, crumbs, cmdk, create, env, BB, ops, alerts, help, account
          main#main-content
```

## Bootstrap (CONFIRMED)

**NOT FOUND:** Nest `GET /edge/platform/bootstrap`.  
**CONFIRMED:** BFF `GET /api/edge-bootstrap` fans out to me + workspaces + active + effective-permissions.

Evidence: `[bff] app/api/edge-bootstrap/route.ts:L52-L143`, `[frontend] providers/edge-platform-provider.tsx:L39-L85`.

```mermaid
sequenceDiagram
  participant UI as EdgePlatformProvider
  participant BFF as edge-bootstrap
  participant CP as ControlPlane
  UI->>BFF: GET
  BFF->>CP: me / workspaces / active / effective-permissions
  BFF-->>UI: payload
```

## Workspace switch (CONFIRMED)

```mermaid
sequenceDiagram
  participant SW as Switcher_or_CMD
  participant P as PlatformProvider
  participant BFF as edge-backend
  participant CP as SwitchWorkspaceUseCase
  SW->>P: switchWorkspace(verticalId)
  P->>BFF: POST workspaces/switch
  BFF->>CP: authorize + revokeAll + create session
  CP-->>BFF: session + opaque token
  BFF->>BFF: cookie persist; strip token from JSON
  P->>P: invalidateQueries(["edge"])
  P->>P: session.refresh()
```

Evidence: `edge-platform-provider.tsx:L49-L54`, `edge-backend/[...path]/route.ts:L91-L128`, `workspaces.controller.ts:L46-L54`, `workspace.use-cases.ts:L47-L81`.

## Persistence (CONFIRMED)

- CP: `edge_workspace_sessions` (token hash, vertical_id, administrator_id)  
- BFF: iron-session `okapi_edge_bff_session` (`workspaceSessionToken`, `activeVerticalId`)

## Conceptual mapping

| Concept | Code | Class |
|---|---|---|
| Vertical = Product perimeter | Products linked to verticals; session by verticalId | CONFIRMED |
| Workspace ≠ Tenant | Distinct modules | CONFIRMED |
| Global Console mode | Absent as chrome flag | CONFIRMED gap |
| Full Vertical Workspace | Stub + shared Platform routes | CONFIRMED partial |
