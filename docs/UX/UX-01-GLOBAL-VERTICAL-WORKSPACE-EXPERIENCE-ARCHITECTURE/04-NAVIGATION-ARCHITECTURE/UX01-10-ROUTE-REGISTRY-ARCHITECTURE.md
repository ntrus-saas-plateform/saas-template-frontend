# UX01-10 — Route & Navigation Registry Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX00-04 (59 pages), UX00-IA-002, NAV-*, PER-001/002.  
> **Date:** 2026-11-23

## Purpose

One registry is the source of truth for:

- Sidebar groups/items  
- Command Menu commands  
- Topbar Create actions  
- Breadcrumb labels  
- Active-route matching  
- Route compatibility on workspace switch  
- Permission / mode visibility  

Divergent static lists caused UX00-NAV-006 and PER-001.

## Target schema

```ts
type RouteScope = "auth" | "global" | "workspace" | "hybrid";
type ActiveMatch = "exact" | "prefix" | "pattern";
type Compat =
  | "global-only"
  | "workspace-compatible"
  | "resource-bound"
  | "orphan-ok";

type EdgeRouteDef = {
  id: string;
  pathPattern: string;
  label: string;
  scope: RouteScope;
  domain: string;
  requiredAnyPermissions?: string[];
  parentId?: string;
  childrenIds?: string[];
  breadcrumbResolver: "static" | "path" | "resource-title";
  activeMatch: ActiveMatch;
  workspaceRequired: boolean;
  compatibility: Compat;
  visibility: {
    modes: Array<"global" | "workspace">;
    mobile: "show" | "overflow" | "hide";
    sidebar: boolean;
    command: boolean;
  };
  createAction?: {
    id: string;
    label: string;
    href?: string;
    permission?: string[];
  };
  implementation: "shipped" | "partial" | "proposed";
  notes?: string;
};
```

## Implementation classes

| Class | Meaning | Rule for UX-01/02 |
|---|---|---|
| `shipped` | Exists in App Router today (UX00-04) | Do not rename casually; document as-is |
| `partial` | Route exists; experience incomplete | Package / harden |
| `proposed` | Target only (e.g. prefixed workspace URLs) | **PROVISIONAL** until D-03; **not** claimed implemented |

## Proposed paths (not shipped)

| Proposed pattern | Status | Rationale |
|---|---|---|
| `/edge/workspaces/[verticalId]/…` | **PROVISIONAL (D-03)** | Shareable context; large migration |
| Flat `/edge/…` + session | Current | Less migration; weaker shareable context |

UX-01 does **not** choose a new URL format arbitrarily. Near-term recommendation: keep shipped flat paths; optionally add prefixed **aliases** later after compatibility + cache contracts.

## Representative registry rows (shipped baselines)

| id | pathPattern | scope | compat | workspaceRequired | impl |
|---|---|---|---|---|---|
| portfolio | `/edge` | hybrid | global-only* | no | shipped |
| workspace.overview | `/edge/workspace` | workspace | workspace-compatible | yes | partial |
| workspace.config | `/edge/workspace/configuration` | workspace | workspace-compatible | yes | partial |
| workspace.admin | `/edge/workspace/administration` | workspace | workspace-compatible | yes | partial |
| tenants.list | `/edge/tenants` | hybrid | workspace-compatible | soft | shipped |
| tenants.detail | `/edge/tenants/[id]` | hybrid | resource-bound | soft | shipped |
| subscriptions.list | `/edge/subscriptions` | hybrid | workspace-compatible | soft | shipped |
| subscriptions.detail | `/edge/subscriptions/[id]` | hybrid | resource-bound | soft | shipped |
| billing | `/edge/billing` | hybrid | workspace-compatible | soft | shipped |
| commercial | `/edge/commercial` | hybrid | workspace-compatible† | soft | shipped |
| security | `/edge/security` | global | global-only† | no | shipped |
| operations | `/edge/operations` | hybrid | workspace-compatible | soft | shipped |
| revenue | `/edge/revenue` | hybrid | workspace-compatible | soft | shipped |
| acquisition | `/edge/acquisition` | hybrid | workspace-compatible | soft | shipped |
| provisioning.* | `/edge/provisioning-*` etc. | hybrid | varies | soft | shipped |
| keycloak | `/edge/keycloak` (orphan) | hybrid | orphan-ok | soft | shipped |
| verticals | `/edge/verticals` | global | global-only | no | shipped |
| backends | `/edge/backends` | global | global-only | no | shipped |
| administrators | `/edge/administrators` | global | global-only | no | shipped |
| audit | `/edge/audit` | hybrid | workspace-compatible | soft | shipped |

\*Portfolio remains available in both modes as escape hatch to ecosystem home.  
†Commercial/Security: visibility in Workspace mode only if dual-mode aware (D-08); else `modes: ["global"]` only.

Full 59-page enumeration lives in UX00-04; UX-02 expands registry coverage to 100% of shipped pages.

## Active matching strategy

1. Prefer `exact` for any route that is a prefix of another (`/edge` vs `/edge/tenants`).  
2. Use `prefix` only when no sibling collision exists.  
3. Detail routes use `pattern` so parent list stays `aria-current` when appropriate.  
4. Never use naïve `pathname.startsWith(href)` across the whole tree (UX00-NAV-002).

## Breadcrumb resolver

| Strategy | Behavior |
|---|---|
| `static` | Label from registry |
| `path` | Segment → `CRUMB_LABELS` map (must include portal, keycloak — CRUMB-001) |
| `resource-title` | Async title when API available; fallback `"Detail"` |

## Consumers (must import registry only)

| Consumer | Uses |
|---|---|
| Sidebar | `visibility.sidebar` + mode + permissions |
| Command Menu | `visibility.command` + mode + permissions |
| Topbar Create | `createAction` + permissions |
| Switch recovery | `compatibility` |
| Tests | Snapshot of ids/paths/permissions |

## Seed code

Post-audit `lib/edge/nav-registry.ts` is a **seed**, not the finished schema. UX-02 evolves it toward `EdgeRouteDef` without inventing endpoints.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-R1 | No nav/CMD/Create entry exists outside the registry. |
| AC-R2 | Every sidebar item declares permissions or explicit `publicWithinAuth`. |
| AC-R3 | Active matching has unit tests for collision pairs. |
| AC-R4 | Proposed prefixed routes remain `implementation: "proposed"` until D-03. |
