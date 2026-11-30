# UX00-05 — Permission and Security Audit

## 1. Frontend permission model

**File:** `lib/edge/permissions.ts`

- `hasEdgePermission` — ALL required must match.
- `hasAnyEdgePermission` — ANY required may match.
- Wildcards: `*` and `prefix:*`.
- Comment: backend remains source of truth.

**Unknown permission:** missing grant → false (safe default for UI helpers).

## 2. Where permissions are loaded

### A. Console UI (bootstrap)

BFF loads:

`GET /api/v1/edge/administrators/{id}/effective-permissions?verticalId=…`

- Response shape (CP): `{ roleIds, permissions, assignments }` — BFF flattens to `string[]`.
- With `verticalId`: GLOBAL + that vertical (per use-case comments).
- Without `verticalId`: GLOBAL only.
- After switch, invalidation + bootstrap should refresh (**if** bootstrap completes).

### B. Control-plane request context

| Path | Permissions in context |
|---|---|
| `EdgeAuthGuard` only | GLOBAL role codes only |
| + `EdgeWorkspaceGuard` / optional | GLOBAL + active vertical |
| BFF | Always forwards workspace token when present |

`me` endpoint accepts **either** `platform:administrators:read` **or** `workspace:read` (OR semantics in `EdgePermissionGuard`).

## 3. Global vs workspace permissions

| Question | Finding |
|---|---|
| Explicit FE distinction global vs vertical? | **No** — flat `string[]` |
| Backend scoped assignments? | Yes — effective-permissions + workspace guard enrichment |
| FE aware of scope? | Only via refreshed effective list |
| FE bag == CP bag on every call? | **Not guaranteed** — see UX00-PER-004 |

## 4. Navigation vs page vs action

| Layer | Enforcement |
|---|---|
| Sidebar | Partial (Acquisition, Revenue, Operations only) |
| Command menu / Create menus | **None** |
| Page components | Many use `EdgeForbiddenState`; uneven |
| Modules (tenants, etc.) | Often stronger than pages |
| Backend controllers | `@RequireEdgePermissions` — authoritative |

**Rule reminder:** UI visibility ≠ authorization. Backend checks remain mandatory.

## 5. Sensitive surfaces

| Surface | Risk | Evidence |
|---|---|---|
| Runtime tooltip includes `bb.url` | Internal URL disclosure | `runtime-status.tsx` resolveStatus for BB |
| Runtime API returns `url`, `tenantRef`, details | Needs least-privilege review | Types + use-case |
| Help link `http://localhost:3000/docs` | Wrong target in prod; info disclosure of local tooling habit | `edge-top-bar.tsx` ~638 |
| Create Tenant/Vertical without perm hide | Over-exposure of affordances | Topbar + command menu |
| Workspace token stripped from browser | Good | BFF switch handler deletes `token` |
| CSRF on mutating edge-backend | `assertEdgeCsrf` | BFF route |

## 6. Route direct access

- Layout only requires authentication + successful bootstrap.
- **No** central route→permission map.
- Deep links rely on page/module checks or API 403.
- Pages without literal checks (acquisition, revenue, operations wrappers, several provisioning modules, workspace stubs, security/audit page shells) depend on child modules — **verify each module** before claiming coverage.

## 7. Wildcard exposure

| Pattern | Risk |
|---|---|
| `*` | Full UI unlock for any `has*` check |
| `platform:*` style | Broad domain unlock |
| Super-admin heuristic in account menu | `permissions.includes("*")` or string includes `SUPER_ADMIN` — display only |

## 8. 403 presentation

Inconsistent: some pages map `EdgeApiError` status 403 to forbidden states; others show generic error. Command menu does not handle 403 on switch.

## 9. Backend checks for shell operations (verified)

| Operation | Permission |
|---|---|
| List workspaces | `workspace:read` |
| Switch / bootstrap workspace | `workspace:switch` |
| Active workspace | `workspace:read` + workspace guard |
| Runtime status | `workspace:read` |
| Revoke session | `security:sessions:revoke` |

## 10. Checklist answers (spec §10)

1. Coherent Global/Workspace? **Partial** — same permission bag.  
2. Explicit distinction? **No** on FE.  
3. Refresh after switch? **Intended yes** via bootstrap invalidation.  
4. Sensitive actions backend-protected? **Yes** for controllers inspected.  
5. FE hides unauthorized? **Inconsistent**.  
6. Direct routes controlled? **Not centrally**.  
7. Unknown perms deny? **Yes** in helpers.  
8. Wildcards excessive? **Possible** with `*`.  
9. Command menu same rules? **No**.  
10. 403 UX? **Uneven**.

## 11. Addendum — FE vs CP permission bags (agent follow-up)

**UX00-PER-004:** Bootstrap may grant vertical-scoped codes in the UI while endpoints guarded only by `EdgeAuthGuard` + `EdgePermissionGuard` (e.g. `GET platform/runtime-status`) evaluate **global** context unless a workspace guard runs. Conversely, with a stored workspace token the BFF may enrich many proxied calls. Operators can see affordances that 403, or miss that some probes ignore vertical scope.

**Fix direction:** Document which CP routes use optional/required workspace guards; align bootstrap permission query with the strictest interpretation used by shell APIs; or always require workspace session for vertical-scoped console work.
