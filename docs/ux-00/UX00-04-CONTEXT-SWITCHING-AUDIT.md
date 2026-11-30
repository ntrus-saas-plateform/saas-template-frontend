# UX00-04 — Context Switching Audit

**Primary files:**  
`providers/edge-platform-provider.tsx`, `app/api/edge-backend/[...path]/route.ts`,  
`app/api/edge-bootstrap/route.ts`, `saas-templates-backend/.../workspace.use-cases.ts`,  
`components/edge/workspace-switcher.tsx`, `components/edge/edge-command-menu.tsx`

## 1. Observed sequence (success path)

| Step | When | Who |
|---|---|---|
| 1 | User selects vertical | Switcher / Command Menu |
| 2 | `pending=true` (switcher only) | Frontend local state |
| 3 | `POST .../workspaces/switch` | Backend creates session, revokes others |
| 4 | BFF stores opaque token + `activeVerticalId` | Cookie session |
| 5 | BFF may refresh Keycloak access token | Best-effort |
| 6 | `invalidateQueries(["edge"])` | React Query |
| 7 | `session.refresh()` | Edge session provider |
| 8 | Bootstrap refetch (via invalidation) | New permissions / activeWorkspace |
| 9 | `pending=false` | Switcher finally |

**Gap:** UI does not define a single “transitioning” platform state. Pages remain interactive with previous React Query data until individual queries refetch.

## 2. Atomicity assessment

| Risk | Status |
|---|---|
| New vertical name + old data | **Possible** — switcher label updates after bootstrap; `tm` / partial caches may lag |
| New name + old permissions | **Possible** briefly between switch response and bootstrap refetch |
| Command menu switch without pending | **Yes** — concurrent interactions allowed |
| Route rewrite | **Absent** |

**Verdict:** Switch is **atomic on the server session**, **not atomic in the UI**.

## 3. Cache isolation

### Invalidation on switch

```ts
await queryClient.invalidateQueries({ queryKey: ["edge"] });
```

### Keys **outside** this prefix (observed)

| Prefix | Domain | Includes verticalId? | Risk |
|---|---|---|---|
| `["tm", …]` | Tenant management | Some keys yes (`portfolio`, `tenants`) | **Not invalidated** on switch — stale until observers remount/refetch rules |
| Other non-`edge` keys | Possible in modules | Varies | Unknown; shell assumes `edge` |

### Keys under `edge` but **without** stable workspace id (examples)

| Key pattern | Risk |
|---|---|
| `["edge","header","alerts"]` | Alerts not scoped to vertical in key |
| `["edge","billing","accounts"]` etc. | Mixed: some include `activeVerticalId`, siblings do not |
| `["edge","commercial",…]` | Mostly product/market filters, not workspace id |
| `["edge","runtime-status"]` | Global report (OK if intentionally global) |

**Conclusion:** Broad invalidation of `["edge"]` is **necessary but insufficient**. Non-`edge` prefixes and missing vertical id in keys break isolation guarantees.

## 4. Error handling

| Failure | Observed behavior |
|---|---|
| API error on switch | Promise rejects; switcher clears pending; **no user-visible error** |
| Command menu switch fail | Silent |
| Session expired mid-switch | BFF 401; client may show auth gate on next bootstrap |
| Permission revoked / no membership | Backend `FORBIDDEN` |
| Vertical not operational | Backend `FORBIDDEN` |
| Incoherent backend payload | BFF may keep previous session if token missing in response |
| Refresh token failure after switch | Caught; comment “client will re-bootstrap” |
| Double submit | Switcher disabled; command menu not |

### Rollback policy (required vs actual)

| Spec | Actual |
|---|---|
| Keep confirmed old context | Server only changes on success; client optimistic label risk via fallback |
| Restore coherent data | No explicit restore; rely on invalidation |
| Explicit error | **Missing** in switcher/command menu |
| Never claim new workspace active | Active id updates only after BFF session save + bootstrap — good if bootstrap fails after BFF save → **desync risk** |

## 5. Order of truth for `activeVerticalId`

Multiple sources exist:

1. BFF session `activeVerticalId` (bootstrap field)
2. `activeWorkspace.vertical.id` / `session.verticalId`
3. Switcher fallback `workspaces[0]`
4. Workspace configuration page fallback `workspaces[0]`
5. Edge session provider `activeVerticalId` (from `/api/edge-auth/session`)

Platform provider resolves:

```ts
bootQuery.data?.activeVerticalId
  ?? activeWorkspace?.vertical?.id
  ?? activeWorkspace?.session?.verticalId
  ?? null
```

Switcher **display** may still show `workspaces[0]` when `activeVerticalId` is null/mismatched — **UI can disagree with backend active session**.

## 6. Journey A — change vertical (audit)

| Step | Spec | Observed |
|---|---|---|
| Select B | Yes | Switcher/command |
| Verify access | Backend membership | Yes |
| Confirm context | New session token | Yes |
| Reconcile session/permissions/cache | Partial | Permissions via bootstrap; cache incomplete |
| Load workspace B | Soft | Same routes |
| Preserve compatible route | **No policy** | Always keep URL |
| Hide A data | **Incomplete** | `tm` / unscoped keys |

## 7. Recommendations (no implementation in UX-00)

1. Introduce `contextSwitchStatus: idle|pending|error` in `EdgePlatformProvider`.
2. Block dependent mutations while pending.
3. On switch: `removeQueries` for workspace-scoped prefixes (`edge` + `tm` + others), keyed by previous vertical.
4. Unify switch entry points (switcher = command menu).
5. Document and implement route compatibility map.
6. Surface errors via toast/inline alert; never silent fail.
7. Remove silent `workspaces[0]` activation for **active** context; allow display-only placeholder with explicit “no active workspace”.
