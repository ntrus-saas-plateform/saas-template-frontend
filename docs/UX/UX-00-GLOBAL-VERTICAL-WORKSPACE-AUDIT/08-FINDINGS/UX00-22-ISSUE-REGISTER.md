# UX00-22 — Issue Register

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console`.  
> **Date:** 2026-11-23

## Counts

| Sev | Count |
|---|---|
| P0 | 3 |
| P1 | 9 |
| P2 | 12 |
| P3 | 8 |
| P4 | 5 |
| **Total** | **37** |

Evidence classes: CONFIRMED unless noted.

---

## P0 — Critical

### UX00-CTX-001 — Silent `workspaces[0]` active resolution

| Field | Value |
|---|---|
| Domain | Context |
| Priority | P0 |
| Class | CONFIRMED |
| Description | Switcher and workspace configuration treat first listed workspace as active when `activeVerticalId` missing/mismatched. |
| Files | `[frontend] workspace-switcher.tsx:L56-L58`; `workspace/configuration/page.tsx:L14-L18` |
| Journey | 01 bootstrap, 02 switch |
| User impact | Believes wrong vertical is active |
| Business impact | Ops/config against unintended vertical |
| Security | Confused authorization boundary |
| Cause | Convenience fallback without product rule |
| Recommendation | Show “No active workspace”; never bind writes to inferred `[0]` |
| AC | Empty/mismatch → empty state; no mutation uses inferred `[0]` |
| Status | Open |

### UX00-CTX-002 — Cache isolation incomplete on switch

| Field | Value |
|---|---|
| Domain | Context / Data |
| Class | CONFIRMED |
| Description | Switch invalidates only `["edge"]`. Tenant module uses `["tm",…]`; some edge keys omit verticalId. |
| Files | `[frontend] edge-platform-provider.tsx:L49-L54`; `edge-tenant-management-module.tsx` tm queryKeys |
| Journey | 02, 04 |
| Impact | Cross-vertical rows may remain visible |
| Recommendation | Namespace workspace queries with verticalId; `removeQueries` for prior scope including `tm` |
| AC | After A→B, no A-scoped results rendered in workspace views |
| Status | Open |

### UX00-RUN-001 — Internal BB URL in runtime tooltips

| Field | Value |
|---|---|
| Domain | Runtime / Security |
| Class | CONFIRMED |
| Description | `businessBackend.url` concatenated into tooltip / sr-only. |
| Files | `[frontend] runtime-status.tsx:L104-L113`; `[backend]` runtime-status use-case returns url |
| Impact | Infra URL disclosure to any `workspace:read` UI consumer |
| Recommendation | Omit/redact URL in FE DTO or gate elevated permission |
| AC | Non-privileged user cannot observe BB base URL via UI |
| Status | Open |

---

## P1 — High

### UX00-CTX-003 — Switch UI non-atomic / silent errors
- **Files:** `edge-platform-provider.tsx:L49-L54`; `edge-command-menu.tsx:L256-L259`; switcher pending only  
- **Fix:** Shared `contextSwitchStatus`; block mutations; toast errors  
- **AC:** Failed switch never shows new vertical as confirmed; user sees error  

### UX00-CTX-004 — No route compatibility policy on switch
- **Evidence:** No `router.push/replace` in switch paths  
- **Fix:** Registry of compatible routes; else redirect workspace overview/global  
- **AC:** Documented policy; incompatible deep links leave prior resource  

### UX00-NAV-001 — Commercial / Security duplicated Platform ↔ Workspace
- **Files:** `edge-shell.tsx` Platform Commercial ~L74; Workspace Commercial ~L230; Security L203 & L222  
- **Fix:** Workspace-scoped routes or remove until built  
- **AC:** Workspace nav does not falsely claim distinct destinations  

### UX00-NAV-002 — Active-state collisions
- **Files:** `itemIsActive` prefix match `edge-shell.tsx:L239-L242`  
- **Fix:** Unique hrefs per intent; scope-aware active rules  

### UX00-NAV-003 — No Global vs Workspace chrome mode
- **Evidence:** Always “Platform control”; no Global option in switcher  
- **Fix:** Explicit modes per UX00-25  

### UX00-PER-001 — Command menu & Create ignore permissions
- **Files:** `edge-command-menu.tsx` Create+NAV; `edge-top-bar.tsx` Create dropdown  
- **Fix:** Filter via same registry as pages  

### UX00-PER-002 — Sidebar over-exposes ungated destinations
- **Evidence:** Only Acquisition/Revenue/Operations use `requiredAnyPermissions`  
- **Fix:** Attach permissions to all nav items  

### UX00-PER-004 — FE effective-permissions vs CP AuthGuard global-only
- **Files:** `[backend] edge-auth.guard.ts:L52-L70`; `[bff] edge-bootstrap` effective-permissions; runtime-status without workspace guard  
- **Fix:** Align shell API guards with bootstrap scope; document bags  
- **AC:** Vertical-only codes cannot unlock global-only endpoints in UI without matching CP path  

### UX00-TOP-001 — Notifications always deep-link to `/edge/operations`
- **Files:** `edge-top-bar.tsx:L565-L569`  
- **Fix:** Typed alerts with resource hrefs  

---

## P2 — Medium

| ID | Title | Evidence |
|---|---|---|
| UX00-NAV-004 | Operations under Tenants | `edge-shell.tsx` Tenants group |
| UX00-NAV-005 | Provisioning 14 top-level items | Provisioning NAV_GROUPS |
| UX00-NAV-006 | Command menu out of sync | Static NAV_COMMANDS subset |
| UX00-NAV-007 | Workspace section stub | `/edge/workspace*` incomplete vs target |
| UX00-TOP-002 | Help API docs → localhost | `edge-top-bar.tsx:L638` |
| UX00-TOP-003 | Env defaults to Lab | `L305-L307` |
| UX00-TOP-004 | Search ≡ Command Menu | Same cmdk |
| UX00-RUN-002 | Lifecycle + runtime dots unlabeled | switcher |
| UX00-RUN-003 | 10s poll no explicit background pause | `runtime-status.tsx` REFRESH_MS |
| UX00-PER-003 | Uneven page forbidden handling | Thin wrappers |
| UX00-CTX-005 | bootstrap activeVerticalId vs activeWorkspace | edge-bootstrap + provider resolve |
| UX00-IA-001 | Dual-purpose Platform routes | commercial/billing/tenants |

---

## P3 — Low

UX00-RSP-001 crumbs hidden until xl · UX00-RSP-002 dense tables overflow · UX00-A11Y-001 drawer no focus trap · UX00-A11Y-002 no skip link · UX00-CRUMB-001 missing labels (portal, keycloak) · UX00-UX-001 acquisition double padding · UX00-UX-002 empty switcher conflates loading · UX00-NAV-008 keycloak orphan route  

---

## P4 — Improvement

UX00-IA-002 nav registry · UX00-IA-003 prefixed workspace URLs · UX00-RUN-004 status legend · UX00-PERF-001 document RQ observer share · UX00-DOC-001 align MASTER UX spec  

---

## Correction dependency order

1. P0 CTX-001, CTX-002, RUN-001  
2. CTX-003, CTX-004, PER-004  
3. Nav registry + NAV-001/002/003 + PER-001/002  
4. Topbar TOP-001/002/003 + runtime semantics  
5. P3 a11y/responsive  
