# UX00-01 — Existing Architecture

**Status:** Fact-based audit (read-only)  
**Scope:** Okapi Edge Admin Console shell — Global Console + Vertical Workspace  
**Primary codebase:** `saas-template-frontend` + `saas-templates-backend` (Edge control plane)  
**Date:** 2026-11-23

## 1. Verdict (observed)

The Edge console is a **single shell** (`EdgeShell` + `EdgeTopBar`) wrapping almost all `/edge/*` routes. Global and workspace concerns share the same navigation surface. A workspace session exists on the backend, but the **information architecture does not yet present a distinct Global Console vs Vertical Workspace**. Most commercial/tenant/billing routes live under “Platform” or “Tenants” and are only *optionally* filtered by `activeVerticalId`.

## 2. Component architecture (real)

```
app/(edge-console)/layout.tsx
  └─ EdgeSessionProvider          # Keycloak BFF session
       └─ EdgePlatformProvider    # bootstrap: me, permissions, workspaces, active*
            └─ EdgeAuthGate       # blocks until authenticated + bootstrap OK
                 └─ EdgeShell
                      ├─ Sidebar (NAV_GROUPS + workspaceNav)  [edge-shell.tsx]
                      ├─ EdgeTopBar
                      │    ├─ WorkspaceSwitcher
                      │    ├─ Breadcrumbs (path segment map)
                      │    ├─ Search → EdgeCommandMenu
                      │    ├─ Create menu
                      │    ├─ Env label
                      │    ├─ BusinessBackendStatusChip
                      │    ├─ Ops health link
                      │    ├─ Notifications (alerts)
                      │    ├─ Help
                      │    └─ Account
                      └─ <main>{children}</main>
```

| Component | Path | Responsibility |
|---|---|---|
| Layout | `app/(edge-console)/layout.tsx` | Isolates Edge from ERP AuthGate/OrgSwitcher |
| Session | `providers/edge-session-provider.tsx` | Auth status, login/logout, session.refresh |
| Platform | `providers/edge-platform-provider.tsx` | Bootstrap payload + switchWorkspace |
| Auth gate | `components/edge/edge-auth-gate.tsx` | Loading / error / sign-in gates |
| Shell | `components/edge/edge-shell.tsx` | Sidebar + mobile drawer + main frame |
| Top bar | `components/edge/edge-top-bar.tsx` | Context chrome + command menu host |
| Switcher | `components/edge/workspace-switcher.tsx` | Vertical selection UI |
| Command menu | `components/edge/edge-command-menu.tsx` | Ctrl/Cmd+K jump palette |
| Runtime status | `components/edge/status/runtime-status.tsx` | BB + per-vertical reachability lights |
| Permissions helpers | `lib/edge/permissions.ts` | UI-only wildcard matching |

**Note:** There is **no** `edge-sidebar-nav.tsx`. Navigation is inlined as `EdgeSidebarNav` inside `edge-shell.tsx` (lines 361–423).

## 3. Data flow — bootstrap

1. Client authenticated → `useQuery(["edge","bootstrap"])` → `edgeApi.bootstrap()` → `GET /api/edge-bootstrap`.
2. BFF (`app/api/edge-bootstrap/route.ts`) in parallel:
   - `GET /api/v1/edge/administrators/me`
   - `GET /api/v1/edge/workspaces` (with workspace session token if present)
   - `GET /api/v1/edge/workspaces/active` (only if workspace token exists)
3. Then loads effective permissions:  
   `GET /api/v1/edge/administrators/{id}/effective-permissions?verticalId=…`
4. Returns `{ me, workspaces, activeWorkspace, permissions, activeVerticalId, hasWorkspaceSession }`.

**Source of truth for active vertical in bootstrap payload:** cookie/session `activeVerticalId` from BFF session, **not** solely the active workspace API response (see route.ts ~140).

## 4. Data flow — workspace switch

1. UI calls `edgeApi.switchWorkspace(verticalId)` → `POST /api/edge-backend/workspaces/switch`.
2. BFF proxies to `POST /api/v1/edge/workspaces/switch` (`workspace:switch` permission).
3. Backend (`SwitchWorkspaceUseCase`): validates membership + operational vertical; **revokes all** prior sessions; creates new workspace session + opaque token.
4. BFF on success: stores `workspaceSessionToken` + `activeVerticalId` in encrypted session; strips token from browser payload; optionally refreshes Keycloak tokens.
5. Frontend: `invalidateQueries({ queryKey: ["edge"] })` then `session.refresh()`.

## 5. Backend endpoints actually used by shell

**Control plane package:** `saas-templates-backend` (`EdgeModule`, `/api/v1/edge/**`).  
**Business runtime:** `edge-business-backend` is probed by runtime-status; it does **not** host `/api/v1/edge` admin routes.  
**There is no Nest `GET /edge/platform/bootstrap`** — console bootstrap is BFF-only.

| Concern | Client | BFF / Backend |
|---|---|---|
| Bootstrap | `/api/edge-bootstrap` | Aggregates me + workspaces + active + effective-permissions (not a single CP route) |
| Session | `/api/edge-auth/session` | Edge BFF iron-session only (`okapi_edge_bff_session`) |
| Switch | `/api/edge-backend/workspaces/switch` | `EdgeWorkspacesController.switch` (`workspace:switch`); BFF stores opaque token, strips it from browser JSON |
| Workspace bootstrap (session issue) | `POST .../workspaces/bootstrap` | Same use-case as switch — **not** console bootstrap |
| List workspaces | via bootstrap | `GET edge/workspaces` (`workspace:read`) |
| Active workspace | via bootstrap | `GET edge/workspaces/active` (+ `EdgeWorkspaceGuard`) |
| Runtime status | `/api/edge-backend/platform/runtime-status` | `EdgeRuntimeStatusController` (`workspace:read`; **no** workspace guard) |
| Ops health | `edgeApi.getOperationsHealth` | `operations/health` |
| Alerts | `edgeApi.listOperationalAlerts` | `operations/alerts` |

### CP permission guards (shell-relevant)

| Guard | Behavior (observed) |
|---|---|
| `EdgeAuthGuard` | JWT → administrator; context permissions = **GLOBAL roles only** |
| `EdgePermissionGuard` | Handler `@RequireEdgePermissions` — **any** listed code grants |
| `EdgeWorkspaceGuard` | Requires workspace header; **replaces** context with GLOBAL + vertical |
| `EdgeOptionalWorkspaceGuard` | Same enrichment when header present; used on some catalog/ops controllers |

BFF proxy attaches `x-edge-workspace-session` on all `/api/edge-backend/*` calls when a token exists.  
FE bootstrap permissions use `effective-permissions?verticalId=` (GLOBAL + that vertical), which can **differ** from CP context on endpoints that never run a workspace guard (see UX00-05 / UX00-PER-004).

## 6. Responsibility map (current vs target model)

| Area | Observed placement | Target model (spec) | Gap |
|---|---|---|---|
| Portfolio / catalog | Platform nav (global) | Global + vertical product mgmt | Partial |
| Commercial / sales / marketing | Platform nav | Vertical workspace commercial | Misplaced as global-first |
| Acquisition / revenue | Platform (permission-gated) | P10 / P11 in workspace | Nav-only gating; pages thin wrappers |
| Subscriptions / billing | Platform | Workspace detail + global supervision | Shared routes, mixed cache keys |
| Tenants | Tenants group | Workspace P8 + global supervision | Uses `activeVerticalId` filter; cache prefix `tm` |
| Provisioning (14 items) | Own mega-group | P7 workspace ops + global supervision | Global IA; oversized |
| Governance | Markets, verticals, BB, admins, security, audit | Global P12 | Mostly correct |
| Workspace section | Overview / config / admin / security / products / commercial | Full vertical workspace | **Stub** — Security & Commercial duplicate global routes |

## 7. Entity confusion risks (observed)

- **Vertical ≈ Workspace in UI:** switcher label is “Switch vertical”; routes remain `/edge/...` not `/edge/workspaces/[id]/...`.
- **Workspace Security → `/edge/security`:** same URL as Governance Security.
- **Workspace Commercial → `/edge/commercial`:** same URL as Platform Commercial.
- **Runtime status ≠ lifecycle status:** switcher shows both a lifecycle color dot and `RuntimeStatusDot`.
- **Tenant cache keys (`tm`)** are outside `["edge"]` invalidation scope.

## 8. Facts vs hypotheses

| Statement | Class |
|---|---|
| Shell navigation is defined only in `edge-shell.tsx` | **Fact** |
| Bootstrap aggregates four backend concerns in BFF | **Fact** |
| Switch rotates workspace sessions server-side | **Fact** |
| Frontend invalidates only `queryKey: ["edge"]` on switch | **Fact** |
| Tenant modules use `["tm", …]` keys | **Fact** |
| Users may see stale tenant lists after switch until remount/refetch | **Hypothesis** (high confidence given RQ key isolation) |
| Most Platform routes are intended as global supervision | **Hypothesis** — code does not declare scope explicitly |

## 9. Dependencies for any UX-01 restructure

1. Central navigation registry (sidebar + command menu + breadcrumbs + permissions diverge today).
2. Cache key policy including workspace id for all workspace-scoped domains (`edge` **and** `tm`).
3. Explicit Global vs Workspace chrome (switcher currently has no “Global console” mode).
4. Route compatibility policy on switch (none implemented).
5. Create-action permission gating (Create menus are static).
