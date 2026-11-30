# UX00-08 — Issue Register

**Severity:** P0 Critical · P1 High · P2 Medium · P3 Low · P4 Improvement  
**Status values:** Open · Accepted · Deferred  

---

## Summary counts

| Severity | Count |
|---|---|
| P0 | 3 |
| P1 | 9 |
| P2 | 12 |
| P3 | 8 |
| P4 | 5 |
| **Total** | **37** |

---

## P0 — Critical

### UX00-CTX-001 — Ambiguous active workspace resolution (silent fallback)

- **Domain:** Context  
- **Description:** Switcher (and workspace configuration page) fall back to `workspaces[0]` when `activeVerticalId` does not resolve, presenting a vertical as active without explicit selection / session confirmation.  
- **Evidence:** `workspace-switcher.tsx` L56–58; `workspace/configuration/page.tsx` L14–18  
- **Impact user:** Wrong vertical context believed active.  
- **Impact business:** Ops/config against unintended vertical.  
- **Impact security:** Confused authorization boundary perception.  
- **Severity / Priority:** P0 / P0  
- **Cause:** Convenience fallback without product rule.  
- **Fix:** If no valid active session, show “No active workspace”; never bind mutations to `[0]` implicitly.  
- **AC:** With empty/mismatched active id, UI shows empty state; no write uses inferred `[0]`.  
- **Status:** Open  

### UX00-CTX-002 — Cache isolation incomplete on workspace switch

- **Domain:** Context / Data  
- **Description:** Switch invalidates only `["edge"]`. Tenant management uses `["tm", …]` and some `edge` keys omit vertical id. Risk of cross-vertical data bleed in UI.  
- **Evidence:** `edge-platform-provider.tsx` L49–54; `edge-tenant-management-module.tsx` queryKeys `tm`; billing mixed keys  
- **Impact:** Stale tenants/billing rows from previous vertical.  
- **Security:** Cross-tenant information disclosure via UI cache.  
- **Severity:** P0  
- **Fix:** Namespace all workspace-scoped queries with `verticalId`; on switch `removeQueries` for previous scope (`edge` + `tm` + domain prefixes).  
- **AC:** After switch A→B, no query result from A remains rendered for workspace-scoped views.  
- **Status:** Open  

### UX00-RUN-001 — Internal BB URL exposed in runtime tooltips

- **Domain:** Runtime / Security  
- **Description:** `BusinessBackendRuntimeStatus.url` included in tooltip/`sr-only` for BB status chip.  
- **Evidence:** `runtime-status.tsx` L104–113; type `url: string | null`; backend returns control base URL  
- **Impact security:** Infrastructure URL disclosure to any user with `workspace:read`.  
- **Severity:** P0  
- **Fix:** Omit `url` from FE DTO or gate with elevated permission; tooltip shows status/latency only.  
- **AC:** Non-privileged user cannot observe BB base URL via UI.  
- **Status:** Open  

---

## P1 — High

### UX00-CTX-003 — Context switch not atomic in UI / incomplete errors

- **Description:** No platform-level pending/error state; switcher pending only; command menu fire-and-forget; failures silent.  
- **Evidence:** `edge-platform-provider.tsx` L49–54; `edge-command-menu.tsx` L256–259; switcher L171–176  
- **Severity:** P1  
- **Fix:** Shared `switchWorkspace` with status; block mutations; toast errors; keep prior confirmed context labels until bootstrap OK.  
- **Status:** Open  

### UX00-CTX-004 — No route compatibility policy on switch

- **Description:** URL preserved unconditionally; child resource may belong to previous vertical.  
- **Evidence:** Switch paths never call `router.push` / replace  
- **Severity:** P1  
- **Fix:** Registry of compatible routes; else redirect to workspace overview or safe global.  
- **Status:** Open  

### UX00-NAV-001 — Commercial / Security duplicated across Platform and Workspace

- **Evidence:** `edge-shell.tsx` Platform Commercial L74; Workspace Commercial L230–234; Security L203 & L222  
- **Severity:** P1  
- **Fix:** Workspace entries must target workspace-scoped routes/responsibilities or be removed until built.  
- **Status:** Open  

### UX00-NAV-002 — Active state collisions across nav groups

- **Evidence:** `itemIsActive` prefix match; duplicate hrefs highlight multiple conceptual items; accordion picks first group  
- **Severity:** P1  
- **Fix:** Unique hrefs per intent; active rules per scope; allow multi-highlight only when intentional.  
- **Status:** Open  

### UX00-NAV-003 — Global vs Workspace model not represented in chrome

- **Description:** No Global Console mode; switcher always vertical-centric; subtitle “Platform control” always.  
- **Severity:** P1  
- **Fix:** Explicit context modes; IA split per UX00-09.  
- **Status:** Open  

### UX00-PER-001 — Command menu & Create actions ignore permissions

- **Evidence:** `edge-command-menu.tsx` Create + NAV_COMMANDS; `edge-top-bar.tsx` Create dropdown  
- **Severity:** P1  
- **Fix:** Filter by same permission registry as pages.  
- **Status:** Open  

### UX00-PER-002 — Sidebar over-exposes ungated destinations

- **Evidence:** Only Acquisition/Revenue/Operations use `requiredAnyPermissions`  
- **Severity:** P1  
- **Fix:** Attach permissions to all nav items; hide or disable consistently.  
- **Status:** Open  

### UX00-TOP-001 — Notifications always deep-link to `/edge/operations`

- **Evidence:** `edge-top-bar.tsx` L565–569  
- **Severity:** P1  
- **Fix:** Typed alerts with resource hrefs.  
- **Status:** Open  

### UX00-PER-004 — FE effective-permissions vs CP AuthGuard global-only context

- **Domain:** Permissions  
- **Description:** Bootstrap flattens `effective-permissions?verticalId=` (GLOBAL + vertical) for the UI. `EdgeAuthGuard` loads **GLOBAL only**; vertical codes enter CP context only via `EdgeWorkspaceGuard` / optional variant. Shell APIs without a workspace guard (e.g. runtime-status) authorize against a different bag than the sidebar.  
- **Evidence:** `edge-auth.guard.ts` L52–70; `edge-bootstrap/route.ts` effective-permissions; `runtime-status.controller.ts` (Auth+Permission only); agent follow-up [Trace edge backend APIs](5b6f35be-0f1c-40c7-ab0d-cdd4f1969e95)  
- **Impact:** UI affordances that 403, or false confidence in vertical-scoped access.  
- **Severity:** P1  
- **Fix:** Align shell API guards with bootstrap scope; document required workspace header; consider FE “global vs workspace” permission views.  
- **AC:** For each shell API, documented which permission bag applies; no vertical-only code unlocks a global-only endpoint in UI without a matching CP path.  
- **Status:** Open  

---

## P2 — Medium

### UX00-NAV-004 — Operations grouped under Tenants

- Misplaces P9 under P8. **Fix:** Platform Operations / Runtime group.  

### UX00-NAV-005 — Provisioning group oversized (14 items)

- Cognitive overload; Keycloak orphaned. **Fix:** Cluster into Registry / Runtime / Lifecycle / Evidence.  

### UX00-NAV-006 — Command menu out of sync with sidebar

- Static subset; missing workspace routes.  

### UX00-NAV-007 — Workspace section is a stub vs target vertical workspace

- Missing customers, plans, billing, provisioning, revenue, audit scoped entries.  

### UX00-TOP-002 — Help API docs hard-coded to localhost

- `edge-top-bar.tsx` L638 — unsuitable for production.  

### UX00-TOP-003 — Environment defaults to “Lab” outside production NODE_ENV

- May mislabel staging. Prefer explicit env var only (fail closed).  

### UX00-TOP-004 — Search and Command Menu duplication without scope

- Acceptable pattern; needs permission/scope parity.  

### UX00-RUN-002 — Lifecycle status vs runtime status adjacent without legend

- Switcher shows both dots.  

### UX00-RUN-003 — Polling every 10s with no explicit background pause

- Performance / noise.  

### UX00-PER-003 — Uneven page-level forbidden handling

- Thin wrappers rely on modules; some shells unscanned.  

### UX00-CTX-005 — Bootstrap `activeVerticalId` can diverge from `activeWorkspace`

- Session field vs active API. Document single source; reconcile on bootstrap.  

### UX00-IA-001 — Platform commercial/sales/billing act as both global and workspace

- Dual-purpose routes without supervision vs management mode.  

---

## P3 — Low

### UX00-RSP-001 — Breadcrumbs hidden until `xl`

### UX00-RSP-002 — Dense modules likely horizontal overflow on mobile

### UX00-A11Y-001 — Mobile drawer lacks focus trap / restore

### UX00-A11Y-002 — No skip-to-content link

### UX00-CRUMB-001 — Missing crumb labels (`portal`, `keycloak`, raw segments)

### UX00-UX-001 — Acquisition page double padding (`p-6` inside shell padding)

### UX00-UX-002 — Switcher empty state conflates loading and no-access

### UX00-NAV-008 — `/edge/provisioning/keycloak` exists but not navigable from IA

---

## P4 — Improvement

### UX00-IA-002 — Introduce central Navigation Registry

### UX00-IA-003 — Consider `/edge/workspaces/[verticalId]/…` URL model (not present today)

### UX00-RUN-004 — Composite status legend / documentation in UI

### UX00-PERF-001 — Deduplicate status observers documentation; verify RQ share

### UX00-DOC-001 — Align MASTER UX spec with implemented shell

---

## Dependency graph (correction order)

1. **P0 cache + active context** (CTX-001, CTX-002)  
2. **P0 URL redaction** (RUN-001)  
3. **Atomic switch + errors + route policy** (CTX-003, CTX-004)  
4. **Nav registry + dedupe + permissions** (NAV-001/002/003, PER-001/002/004, IA-002)  
5. **Topbar notifications/help/env** (TOP-001/002/003)  
6. **Runtime semantics** (RUN-002/003)  
7. **Responsive/a11y polish** (P3)

---

## Journey coverage gaps (E2E not executed)

| Journey | Documented | Automated proof |
|---|---|---|
| A Vertical switch | UX00-04 | Missing |
| B Commercial | Partial via routes | Missing |
| C Acquisition→Provisioning | Routes exist as modules | Missing |
| D Tenant management | Module + `tm` cache issue | Missing |
| E Runtime incident | Topbar→operations only | Missing |
