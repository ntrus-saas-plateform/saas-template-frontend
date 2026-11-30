# UX-01 — Global Shell Improvement — Implementation Report

**Status:** Implemented in `saas-template-frontend`  
**Scope:** Application shell, sidebar IA, topbar, workspace switcher, command menu, breadcrumbs, action center, runtime/help/notifications integration.

## Architecture before → after

| Area | Before | After |
|------|--------|-------|
| Nav IA | Flat “Platform” + long Provisioning lists | Grouped Global Console IA (Ecosystem, Product & Market, Commercial, Tenants, Ops, Provisioning hierarchy, Governance) |
| Workspace nav | Single “Workspace” flat list | `EDGE_WORKSPACE_GROUPS` (Overview, Commercial, Tenants & Ops, Admin) |
| Breadcrumbs | Inline path split in topbar | Shared `lib/edge/route-crumbs.ts` with scope prefix + UUID masking |
| Create actions | Permission-only | Scope-aware via `filterCreateActions` (global vs workspace) |
| Switch lifecycle | `idle \| pending \| error` | `idle → validating → switching → synchronizing → idle \| error` with local validation |
| Scope chrome | Implicit | Explicit Global/Workspace badges in sidebar + topbar |

## Components refactored

- `components/edge/edge-shell.tsx` — multi-expand sections, scope banner, workspace groups
- `components/edge/edge-top-bar.tsx` — crumbs registry, scope chip, env verification, docs guard, scoped health label, filterCreateActions
- `components/edge/edge-command-menu.tsx` — scoped creates, richer result descriptions
- `components/edge/workspace-switcher.tsx` — phase labels, inline switch errors
- `providers/edge-platform-provider.tsx` — switch lifecycle + unavailable/disabled validation
- `lib/edge/nav-registry.ts` — enterprise IA rewrite
- `lib/edge/route-crumbs.ts` — breadcrumb metadata registry

## New files

- `lib/edge/route-crumbs.ts` (+ `route-crumbs.test.ts`)
- `lib/edge/nav-registry.test.ts`
- `docs/UX/UX-01-GLOBAL-SHELL-IMPROVEMENT/*`

## Navigation improvements

- Verified routes only (markets, readiness, backends, provisioning sections, etc.)
- Twin destinations suppressed in Global groups when Workspace mode owns them
- Provisioning split into Control / Infra / Activation groups
- Active route + nested awareness retained; multi-section expand with route-driven defaults

## Workspace switching

- Validates workspace exists in bootstrap list before API
- Rejects DEACTIVATED / RETIRED / ARCHIVED locally
- Blocks concurrent switches
- Clears `edge` + `tm` query caches then re-bootstrap (no optimistic active workspace)
- Route compatibility via existing `workspace-route-policy`

## Command menu / actions

- Unified `switchWorkspace` / `exitWorkspace` from platform provider
- Permission + chrome-scope create actions
- Descriptions searchable in cmdk values

## Remaining blockers

- Full WCAG certification not claimed (targeted improvements only)
- Broader shell component tests are unit/integration focused; e2e shell coverage depends on auth environment
