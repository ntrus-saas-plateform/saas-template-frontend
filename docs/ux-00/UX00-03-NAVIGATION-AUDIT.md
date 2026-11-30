# UX00-03 — Navigation Audit

**Primary files:**  
`components/edge/edge-shell.tsx`, `edge-top-bar.tsx`, `edge-command-menu.tsx`, `workspace-switcher.tsx`

## 1. Sidebar — actual groups (verified)

### Platform
Portfolio, Catalog, Commercial, Marketing, Sales, Acquisition*, Revenue*, Subscriptions, Billing  
\*Acquisition / Revenue filtered by `requiredAnyPermissions`.

### Tenants
Operations*, Tenant Management, Provisioning Ops  
\*Operations permission-gated.

### Provisioning (14 entries)
Registry → Evidence Viewer (full list in shell lines 120–193).  
**Keycloak** route exists but is **not** in the sidebar.

### Governance
Markets, Market readiness, Verticals studio, Business Backends, Administrators, Security, Audit.

### Workspace (only if `hasWorkspace`)
`hasWorkspace = Boolean(activeVerticalId) || workspaces.length > 0`  
Items: Overview, Products*, Commercial*, Configuration, Administration, Security  
\*Products / Commercial inserted only when `activeVerticalId` is set.

## 2. Duplication & conflict matrix

| Issue | Evidence | Impact |
|---|---|---|
| Commercial in Platform **and** Workspace | Both href `/edge/commercial` | Same page; false sense of workspace commercial |
| Security in Governance **and** Workspace | Both href `/edge/security` | Same page; no workspace-scoped security |
| Configuration: Provisioning vs Workspace | `/edge/provisioning/configuration` vs `/edge/workspace/configuration` | Different domains — **not** duplicates; naming collision risk |
| Administration only under Workspace | Stub page | Incomplete vs target “Workspace Administration” |
| Products under Workspace only | `/edge/verticals/{id}/products` | Catalog still global under Platform |
| Operations under “Tenants” | `/edge/operations` is platform ops | Misgrouped (P9 ≠ P8) |
| Markets / Market readiness under Governance | Reasonable for global | Not available as workspace market ops |
| Business Backends under Governance | Correct globally | No vertical-scoped BB ops view |
| Active-state collisions | `itemIsActive` uses prefix match | `/edge/security` active in **two** sections; `/edge/commercial` likewise; `/edge/provisioning/*` vs `/edge/provisioning-requests` OK (different prefixes) |
| Accordion opens first matching section | `groupContainsPath` first hit | With Security duplicate, first group in list wins (Governance before Workspace) |

## 3. Permission filtering gaps (sidebar)

| Item | Gated? |
|---|---|
| Acquisition, Revenue, Operations | Yes (`requiredAnyPermissions`) |
| All other Platform / Tenants / Provisioning / Governance / Workspace items | **No** — visible to any authenticated Edge admin |
| Workspace section visibility | Based on workspace list presence, **not** `workspace:read` |

Pages often enforce permissions internally; sidebar over-exposes navigation.

## 4. Topbar audit

| Control | Observation |
|---|---|
| Mobile toggle | Present; opens drawer (`lg:hidden`) |
| Logo | Sidebar + compact topbar (sm–lg) |
| Workspace switcher | Always shown; no “Global” option |
| Breadcrumbs | Path-segment map; UUIDs → “Detail”; missing labels (`portal`, `keycloak`); hidden below `xl` |
| Search | Opens same Command Menu as Ctrl/Cmd+K |
| Create menu | Static links: Vertical, Product, Business Backend, Tenant — **no permission checks** |
| Env indicator | `NEXT_PUBLIC_EDGE_ENV_LABEL` or defaults **Prod** / **Lab** by `NODE_ENV` — Lab default in non-production |
| BB status chip | Global BB reachability |
| Ops health | Links always to `/edge/operations` |
| Notifications | Alert items also link to `/edge/operations` (not resource deep-links) |
| Help → API docs | Hard-coded `http://localhost:3000/docs` |
| Account | Shows permission count / super-admin heuristic + vertical label |

**Density:** High on desktop; many controls collapse on small screens (search icon, env, BB chip, health text).

## 5. Command Menu audit

| Check | Result |
|---|---|
| Routes real? | Yes for listed hrefs |
| Permission filtered? | **No** |
| Scope aware? | **No** — flat global list |
| Create actions gated? | **No** |
| Workspace switch errors? | `void switchWorkspace(...)` — **no pending, no toast, no rollback UI** |
| Distinct from switcher rules? | Weaker than switcher (no pending lock) |
| Keyboard | Ctrl/Cmd+K capture on `/edge*`; Esc closes |
| Mobile | Openable via search icon; overlay usable |

## 6. Workspace Switcher audit

### Behavior verified in code

- Reads `workspaces`, `activeVerticalId`, `switchWorkspace`, `isLoading`.
- Active resolution: `find(activeVerticalId) ?? workspaces[0]` (**silent fallback**).
- Empty list → link to `/edge/verticals`.
- Shows lifecycle tone + `RuntimeStatusDot`.
- Search if `workspaces.length > 5`.
- Local `pending` disables trigger/items; `.finally` clears pending.
- Footer: Manage / Create vertical (global links).

### Functional test matrix (code-based; not E2E-executed)

| # | Scenario | Expected by spec | Observed |
|---|---|---|---|
| 1 | No workspace | Clear empty CTA | Link “Select vertical” / Loading |
| 2 | One workspace | Show it | OK; may auto-display via fallback |
| 3 | Many | Search >5 | OK |
| 4 | Active valid | Match id | OK |
| 5 | Active missing from list | Must not invent | **Falls back to `[0]`** — fail |
| 6 | Disabled vertical | Backend filters non-operational | List only operational; stale session possible |
| 7 | Initial loading | Loading label | Only when list empty + `isLoading` |
| 8 | Bootstrap error | Gate handles | Switcher not reached |
| 9 | Switch success | Pending then new label | Pending covers await; no route policy |
| 10 | Switch fail | Keep old + error | Pending clears; **no error UI** |
| 11 | Double click | Blocked | Disabled while pending |
| 12 | Rapid multi-switch | Serialize | Disabled helps; command menu bypasses |
| 13 | Incompatible route | Redirect/preserve policy | **None** |
| 14 | Vertical removed mid-session | Reconcile | Fallback / stale until bootstrap refresh |
| 15 | Permissions change | Refresh | Only after successful switch bootstrap invalidation |

## 7. Navigation registry recommendation

**Needed:** single `EdgeNavRegistry` consumed by sidebar, command menu, breadcrumbs, create menu, and access checks.

Suggested fields (target): route, label, group, scope (`global`|`workspace`), domain, permission(s), icon, breadcrumb resolver, activation rule, workspace compatibility, mobile visibility, contextual actions.

## 8. Issues cross-ref

See `UX00-08-ISSUE-REGISTER.md`: UX00-NAV-001…, UX00-CTX-001…, UX00-TOP-001…
