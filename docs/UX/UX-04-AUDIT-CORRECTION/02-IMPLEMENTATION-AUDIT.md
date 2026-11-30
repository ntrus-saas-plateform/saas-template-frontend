# 02 — Implementation Audit

## Inventory (actual)

| Area | Location |
|------|----------|
| Context provider | `providers/edge-platform-provider.tsx` |
| Identity resolve | `lib/edge/resolve-active-vertical.ts` |
| Route policy | `lib/edge/workspace-route-policy.ts` |
| Nav IA | `lib/edge/nav-registry.ts` (`EDGE_WORKSPACE_GROUPS`) |
| Workspace dashboard | `components/edge/workspace-console/*` |
| Global dashboard | `components/edge/global-console/*` |
| Domain modules | sales, billing, subscriptions, acquisition, TM, ops, revenue, commercial, marketing, provisioning |
| BE session guard | `edge-optional-workspace.guard.ts` |
| BE dual-mode lists | billing, sales, ops, acquisition, provisioning stats |

## Findings

| ID | Sev | Module | Evidence | Status |
|----|-----|--------|----------|--------|
| F-AUD-001 | P0 | Ops alerts body | Workspace dashboard / top-bar called `listOperationalAlerts` **without** `verticalId` while keys were scoped | **Fixed** |
| F-AUD-002 | P1 | Billing cache | Secondary lists (`credit-notes`, `collections`, recon, disputes, …) omitted `activeVerticalId` in queryKey | **Fixed** (keys); body filter still BE-limited for some lists |
| F-AUD-003 | P1 | Revenue/Business cache | metrics/commission/alerts/reports/audit keys omitted vertical | **Fixed** keys; FE passes `verticalId` where client supports |
| F-AUD-004 | P1 | TM secondary | lifecycle/exceptions/migrations/… keys omitted vertical | **Fixed** keys |
| F-AUD-005 | P1 | Marketing products | `listProducts` without `verticalId` | **Fixed** |
| F-AUD-006 | P2 | Subscriptions trials | Key scoped; BE `GET /trials` dual-mode via product→vertical | **Fixed** |
| F-AUD-007 | P2 | Billing collections/credit-notes/disputes/recon | collections/credit-notes/disputes dual-mode; recon stays platform-wide (no vertical col) | **Partially fixed** (recon deferred) |
| F-AUD-008 | P2 | Business alerts/reports repo | DTO accepted `verticalId`; PG lacked column — migration `149` + list/create dual-mode | **Fixed** |
| F-AUD-009 | P3 | Nav | `ws-customers` / `ws-sales` dual-highlight on `/edge/sales` | **Fixed** (`?section=` + `isNavHrefActive`) |
| F-AUD-010 | — | Identity | `resolveConfirmedVerticalId` never falls back to `workspaces[0]` | **Pass** |
| F-AUD-011 | — | Switch | Lifecycle validating→switching→synchronizing; clears `edge`/`tm`/`p9` | **Pass** |

## Root causes (cluster)

1. QueryKey isolation added in waves without always wiring API params (F-AUD-001).
2. Dual-mode BE incomplete for some P6/P5/P11 secondary tables (F-AUD-006–008).
3. Secondary module lists treated as “platform reference” without cache partitioning (F-AUD-002–005).
