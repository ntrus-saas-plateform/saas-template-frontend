# UX00-11 — Permission Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console`.  
> **Date:** 2026-11-23

## FE helpers (CONFIRMED)

`[frontend] lib/edge/permissions.ts`

- `hasEdgePermission` — ALL required must match  
- `hasAnyEdgePermission` — ANY  
- Wildcards: `*` and `prefix:*`  
- Empty/unknown grants → **false** (safe UI default)  
- Comment: backend remains SoT  

## Where UI permissions come from (CONFIRMED)

BFF bootstrap → `GET /api/v1/edge/administrators/:id/effective-permissions?verticalId=`  
Flattens `{ roleIds, permissions, assignments }` → `string[]`.  
With verticalId: GLOBAL + that vertical. Without: GLOBAL only.

## CP request context (CONFIRMED)

| Guard | Bag | Evidence |
|---|---|---|
| `EdgeAuthGuard` | GLOBAL roles only | `edge-auth.guard.ts:L52-L70` |
| `EdgePermissionGuard` | ANY listed `@RequireEdgePermissions` | OR semantics |
| `EdgeWorkspaceGuard` | Replaces with GLOBAL + vertical | requires workspace header |
| `EdgeOptionalWorkspaceGuard` | Enrich when header present | catalog/ops pattern |

BFF attaches `x-edge-workspace-session` when token exists (`edge-backend/[...path]/route.ts:L62-L66`).

## Shell / sensitive actions matrix

| Action | UI permission | Backend authorization | Scope | Enforcement | Finding |
|---|---|---|---|---|---|
| View shell nav (most items) | None | N/A (nav only) | Global | FE hide incomplete | UX00-PER-002 |
| Acquisition nav | acquisition:read/manage | Module + APIs | Hybrid | Sidebar gated | OK pattern |
| Revenue nav | revenue:read / business:read | Module | Hybrid | Sidebar gated | OK pattern |
| Operations nav | operations overview/alerts/catalog | Module | Global | Sidebar gated | OK pattern |
| Create vertical (topbar/CMD) | **None** | Vertical create APIs | Global | Backend must deny | UX00-PER-001 |
| Create product | None in menus; page has products:create | CP product create | Hybrid | Page OK, menu weak | PARTIAL |
| Create tenant affordance | None in Create menu | TM register perms in module | Hybrid | Over-affordance | UX00-PER-001 |
| Switch workspace | None in UI | `workspace:switch` | Workspace | CP enforces | CONFIRMED |
| List workspaces | via bootstrap | `workspace:read` | — | CP | CONFIRMED |
| Runtime status chip | None (always if shell loads) | `workspace:read` | Global bag | May 403 if only vertical-scoped | UX00-PER-004 |
| Invite administrator | Page: administrators:invite | CP | Global | Page gated | CONFIRMED sample |
| Suspend tenant | Module TM perms | CP TM | Vertical-filtered | Module | CONFIRMED module checks |
| Subscription activate/suspend | Detail page literals | P5 APIs | Hybrid | Page gated | CONFIRMED sample |
| Billing mutations | Billing page perms | P6 APIs | Hybrid | Page gated | CONFIRMED sample |
| Provisioning cancel/approve | Request detail perms | P7 APIs | Hybrid | Page gated | CONFIRMED sample |
| Security revoke sessions | security:sessions:revoke | CP revoke | Global | CP | CONFIRMED controller |
| Audit read | audit:read (module) | CP | Hybrid verticalId | Module | PARTIALLY CONFIRMED |

## Direct route bypass

**CONFIRMED:** Layout only requires authenticated + bootstrap success. No central route permission map. Deep links depend on page/module + CP 403.

## Wildcards

`*` unlocks all FE `has*` checks. Account menu treats `*` or string containing `SUPER_ADMIN` as “Platform super admin” (display only).

## Checklist (mandate §9)

1. Global/Workspace FE coherence — **Partial**  
2. Explicit FE distinction — **No**  
3. Refresh after switch — **Intended** via bootstrap invalidation  
4. Backend protects sensitive — **Yes** for inspected controllers  
5. FE hides unauthorized — **Inconsistent**  
6. Direct routes controlled — **Not centrally**  
7. Unknown deny — **Yes** in helpers  
8. Wildcards excessive — **Possible**  
9. CMD same rules — **No**  
10. 403 UX — **Uneven**  
