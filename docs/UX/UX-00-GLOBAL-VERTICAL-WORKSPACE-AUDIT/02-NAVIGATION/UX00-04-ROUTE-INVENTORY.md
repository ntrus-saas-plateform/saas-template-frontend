# UX00-04 — Route Inventory

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console`.  
> **Date:** 2026-11-23

## Method

Filesystem glob of `app/(edge-console)/edge/**/page.tsx` + static permission string scan.  
**CONFIRMED count: 59 pages.**  
**NOT FOUND:** `/edge/workspaces/[verticalId]/…` (design target only).  
**NOT FOUND:** any `/edge/*` App Router page outside `(edge-console)`.

Breadcrumbs: **CONFIRMED** path-only in `[frontend] components/edge/edge-top-bar.tsx` (`crumbsFromPath` + `CRUMB_LABELS`; UUID → `"Detail"`). No page sets `breadcrumb`/`crumbs` on PageHeader.

## Complete URL list (CONFIRMED)

### Auth / root / workspace (5)

| Route | Scope | WS required | Page perms (literals / module) | Nav |
|---|---|---|---|---|
| `/edge/login` | Auth | No | Pre-bootstrap | Outside shell when anonymous |
| `/edge` | Hybrid | No | products/verticals read | Sidebar Portfolio |
| `/edge/workspace` | Workspace | Yes | Empty without vertical | Workspace Overview |
| `/edge/workspace/configuration` | Workspace | Soft* | Falls back to `workspaces[0]` | Workspace |
| `/edge/workspace/administration` | Workspace | Soft | Memberships API | Workspace |

\*Fallback = **UX00-CTX-001**.

### Platform commercial / GTM (selected)

| Route | Domain | Notes |
|---|---|---|
| `/edge/catalog`, `/new`, `/[productId]` | Catalog | Hybrid vertical filter |
| `/edge/commercial`, `/plans/[id]` | Commercial | Also linked from Workspace nav (**same href**) |
| `/edge/marketing` | Marketing | Studio |
| `/edge/sales`, `/opportunities/[id]` | Sales | Studio |
| `/edge/acquisition` | P10 | Thin → `EdgeAcquisitionModule` |
| `/edge/revenue` | P11 | Thin → `EdgeRevenueModule`; sidebar gated |
| `/edge/subscriptions`, `/[id]` | P5 | Studio + lifecycle detail |
| `/edge/billing`, `/portal` | P6 | Mixed cache keys w/ verticalId |
| `/edge/readiness` | Market readiness | Distinct from provisioning readiness |
| `/edge/operations` | P9 | Thin module; sidebar gated |
| `/edge/markets` | Governance | UI expects chosen vertical |
| `/edge/backends` | BB registry | |
| `/edge/verticals`, `/[id]`, `/[id]/products` | Vertical studio | Products also under Workspace nav |

### Tenants (2)

| Route | Domain | Notes |
|---|---|---|
| `/edge/tenants` | P8 | Module; RQ prefix `tm` |
| `/edge/tenants/[id]` | P8 | Detail module |

### Security / people / audit (4)

| Route | Notes |
|---|---|
| `/edge/security` | Also Workspace Security link — **same URL** |
| `/edge/administrators`, `/[id]` | P12 |
| `/edge/audit` | Uses `activeVerticalId` in query |

### Provisioning (28)

Studios: registry (+ section detail), capacity (+ request/decision detail), workflows (+ instance/definition/task), infrastructure (+ resource/database), product-controls (+ endpoint/exchange), provisioning-requests (+ id).

Thin modules: onboarding, agents, certification, evidence (same certification module), reconciliation, lifecycle, readiness (activation), experience, configuration, **keycloak** (**orphan** — not in sidebar).

## Sidebar vs Command Menu vs orphan

| Present in sidebar | Present in CMD | Orphan / deep-only |
|---|---|---|
| Most NAV_GROUPS | Subset (~12) | keycloak, most details, portal, catalog/new, plans/[id], opportunities/[id] |

## Direct URL / refresh (CONFIRMED expectations)

| Scenario | Behavior |
|---|---|
| Refresh authenticated `/edge/*` | Session + bootstrap; workspace token from BFF cookie |
| Deep link without page gate | Renders if auth OK; API 403 varies by page |
| Switch workspace while on child id | **No** route rewrite — resource may belong to prior vertical |

## Gaps vs mandate columns

Per-route mobile/empty/error matrices for all 59: **PARTIALLY CONFIRMED** (patterns documented; exhaustive per-page UX state pass NOT VERIFIED on device).
