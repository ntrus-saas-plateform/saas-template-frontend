# UX00-02 — Route Inventory

**Source:** `app/(edge-console)/**/page.tsx` — **59** pages found.  
**Method:** filesystem inventory + static scan of permission string literals and `useEdgePlatform` usage.  
**Breadcrumbs:** resolved in `edge-top-bar.tsx` via `CRUMB_LABELS` + UUID → `"Detail"` — **no per-page breadcrumb resolvers**.  
**Proposed target routes** (`/edge/workspaces/[verticalId]/…`) : **not present** in codebase.

## Legend

| Scope (observed) | Meaning |
|---|---|
| Global | Platform/governance surface; not gated on active workspace for render |
| Workspace-aware | Uses `activeVerticalId` / workspace APIs for data or empty states |
| Mixed | Same route serves both; filter optional |
| Thin | Page is a wrapper; permissions may live in child module |

| Workspace required | Meaning |
|---|---|
| No | Usable without active vertical |
| Soft | Works better with vertical; may fall back or empty |
| Yes | Empty/error without vertical |

## Full inventory

| Route | Scope | Domain | WS req | Page-level perms (literals / notes) | Breadcrumb | Mobile |
|---|---|---|---|---|---|---|
| `/edge/login` | Auth | P12 | No | None (gate bypasses shell) | — | OK |
| `/edge` | Global | Portfolio | No | `platform:products:read`, `platform:verticals:read` | Console | OK |
| `/edge/catalog` | Mixed | Catalog | Soft | products read/create | Catalog | OK |
| `/edge/catalog/new` | Mixed | Catalog | Soft | `platform:products:create` | New | OK |
| `/edge/catalog/[productId]` | Mixed | Catalog | Soft | products/publication | Detail | Tables dense |
| `/edge/commercial` | Mixed | Commercial | Soft | many `platform:commercial:*` | Commercial | Dense |
| `/edge/commercial/plans/[id]` | Mixed | Commercial | Soft | plans/readiness/offers | Detail | Dense |
| `/edge/marketing` | Mixed | Marketing | Soft | `platform:marketing:*` | Marketing | Dense |
| `/edge/sales` | Mixed | Sales | Soft | `platform:sales:*` | Sales | Dense |
| `/edge/sales/opportunities/[id]` | Mixed | Sales | Soft | opportunities/activities | Detail | Dense |
| `/edge/acquisition` | Mixed | P10 | Soft | **None in page** — module owns UX | Acquisition | Thin wrapper + extra `p-6` |
| `/edge/revenue` | Mixed | P11 | Soft | **None in page** — nav gated | Revenue | Thin |
| `/edge/subscriptions` | Mixed | P5 | Soft | subscriptions\* | Subscriptions | Dense |
| `/edge/subscriptions/[id]` | Mixed | P5 | Soft | update/approve/activate… | Detail | Dense |
| `/edge/billing` | Mixed | P6 | Soft | billing\* (partial keys include vertical) | Billing | Dense |
| `/edge/billing/portal` | Mixed | P6/P10 | Soft | portal/accounts read | — (`portal` unlabeled in crumbs) | OK |
| `/edge/operations` | Global | P9 | Soft | **None in page** — nav gated | Operations | OK |
| `/edge/tenants` | Mixed | P8 | Soft | **None in page**; module has `platform:tenant_management:*` | Tenants | Dense |
| `/edge/tenants/[id]` | Mixed | P8 | Soft | Module-level | Detail | Dense |
| `/edge/provisioning-requests` | Global/Mixed | P7 | Soft | `platform:provisioning_requests:read` | Provisioning Ops | Dense |
| `/edge/provisioning-requests/[id]` | Mixed | P7 | Soft | read/history/cancel… | Detail | Dense |
| `/edge/provisioning/registry` | Global | P7 | No | registry/platforms/… | Registry | Dense |
| `/edge/provisioning/registry/[section]/[id]` | Global | P7 | No | manage/certify… | Detail | Dense |
| `/edge/provisioning/capacity` | Global | P7 | No | placement/capacity/policy | Capacity | Dense |
| `/edge/provisioning/capacity/requests/[id]` | Global | P7 | No | placement\* | Detail | Dense |
| `/edge/provisioning/capacity/decisions/[id]` | Global | P7 | No | placement:read | Detail | Dense |
| `/edge/provisioning/workflows` | Global | P7 | No | workflow\* | Workflows | Dense |
| `/edge/provisioning/workflows/[id]` | Global | P7 | No | workflow manage/pause | Detail | Dense |
| `/edge/provisioning/workflows/definitions/[id]` | Global | P7 | No | definition read/publish | Detail | Dense |
| `/edge/provisioning/workflows/tasks/[id]` | Global | P7 | No | task assign/approve | Detail | Dense |
| `/edge/provisioning/product-controls` | Global | P7/P9 | No | product_control\* | Product Control | Dense |
| `/edge/provisioning/product-controls/endpoints/[id]` | Global | P7 | No | validate/handshake | Detail | Dense |
| `/edge/provisioning/product-controls/exchanges/[id]` | Global | P7 | No | reconcile | Detail | Dense |
| `/edge/provisioning/infrastructure` | Global | P7 | No | infrastructure/database | Infrastructure | Dense |
| `/edge/provisioning/infrastructure/databases/[id]` | Global | P7 | No | verify/rotate | Detail | Dense |
| `/edge/provisioning/infrastructure/resources/[id]` | Global | P7 | No | reconcile | Detail | Dense |
| `/edge/provisioning/configuration` | Global | P7 | Soft | **None in page** (module) | Configuration | Thin |
| `/edge/provisioning/experience` | Global | P7 | Soft | Module | Experience | Thin |
| `/edge/provisioning/readiness` | Global | P7 | Soft | Module | Readiness | Thin |
| `/edge/provisioning/lifecycle` | Global | P7 | Soft | Module | Lifecycle | Thin |
| `/edge/provisioning/onboarding` | Global | P7 | Soft | Module | Onboarding | Thin |
| `/edge/provisioning/reconciliation` | Global | P7 | Soft | Module | Reconciliation | Thin |
| `/edge/provisioning/agents` | Global | P7 | Soft | Module | Agents | Thin |
| `/edge/provisioning/certification` | Global | P7 | Soft | Module | Certification | Thin |
| `/edge/provisioning/evidence` | Global | P7 | Soft | Same certification module (evidence tab) | Evidence | Thin |
| `/edge/provisioning/keycloak` | Global | P7/P12 | Soft | Module — **not in sidebar** | keycloak (raw) | Thin |
| `/edge/markets` | Hybrid (needs chosen vertical in UI) | Governance | Soft | taxonomy/profiles/contracts | Markets | OK |
| `/edge/readiness` | Global | Governance | Soft | readiness:evaluate, products:read | Readiness | OK |
| `/edge/verticals` | Global | Vertical mgmt | No | Studio module | Verticals | OK |
| `/edge/verticals/[id]` | Global | Vertical mgmt | No | Studio detail | Detail | OK |
| `/edge/verticals/[id]/products` | Workspace link | Catalog | Soft | products read/create | Products | OK |
| `/edge/backends` | Global | BB registry | No | backends read/manage | Business Backends | OK |
| `/edge/administrators` | Global | P12 | No | administrators read/invite | Administrators | OK |
| `/edge/administrators/[id]` | Global | P12 | No | suspend/deactivate… | Detail | OK |
| `/edge/security` | Global (**also Workspace nav**) | P12 | No | Page: `security:sessions:read`, policies, delegation, emergency-access | Security | OK |
| `/edge/audit` | Hybrid | P12 | Soft | `audit:read`; query uses `activeVerticalId` | Audit | OK |
| `/edge/workspace` | Workspace | Workspace | Yes | Empty without vertical | Workspace | Stub |
| `/edge/workspace/configuration` | Workspace | Workspace | Yes* | Falls back to `workspaces[0]` | Configuration | Stub |
| `/edge/workspace/administration` | Workspace | Workspace | Soft | Thin | Administration | Stub |

\*Fallback to first workspace is a **context bug risk** (see issue register).

## Sidebar coverage gaps

Routes that exist but are **absent from `NAV_GROUPS` / `workspaceNav`**:

- `/edge/login`
- `/edge/catalog/new`, `/edge/catalog/[productId]`
- `/edge/commercial/plans/[id]`
- `/edge/sales/opportunities/[id]`
- `/edge/billing/portal`
- `/edge/provisioning/keycloak`
- Most provisioning detail child routes
- `/edge/administrators/[id]`, `/edge/tenants/[id]`, `/edge/subscriptions/[id]`
- `/edge/verticals/[id]` (studio opens from list)

## Command menu coverage

`NAV_COMMANDS` is a **subset** of sidebar (12 nav targets). Missing vs sidebar: Marketing, Sales, Acquisition, Revenue, Commercial, Markets, Readiness, Audit (present), most Provisioning children, Workspace section.

## Access / empty / error (patterns observed)

| Pattern | Where |
|---|---|
| `EdgeForbiddenState` | Many platform pages with explicit permission checks |
| Module-level forbidden | Tenants, acquisition, several provisioning modules |
| Empty without workspace | `/edge/workspace*` |
| Silent silent fallback to `workspaces[0]` | Workspace configuration page |
| No route-level guard in layout | Any authenticated admin can hit URL; backend enforces |

## Direct URL / refresh / back-forward

| Scenario | Observed expectation |
|---|---|
| Refresh on `/edge/*` | Session + bootstrap reload; workspace token from BFF cookie |
| Direct deep link | Page renders if auth OK; API 403 → page/module handling varies |
| Browser back after switch | **No** route rewrite on switch — URL may stay on old resource id |
| Workspace child after switch | Resource ids may belong to previous vertical — **isolation risk** |

## Inventory completeness

- ✅ All `page.tsx` under `(edge-console)` listed (59).
- ✅ No invented `/edge/workspaces/[verticalId]` routes.
- ⚠️ Permission columns reflect **string literals in page files**; modules may add more.
- ⚠️ Domain tags (P5–P12) are mapping aids from product model, not code annotations.
