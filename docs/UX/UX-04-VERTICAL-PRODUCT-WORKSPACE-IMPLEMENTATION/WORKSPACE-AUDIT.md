# UX-04 — Workspace Audit

**Repo:** `saas-template-frontend` · **Branch:** `feature/console`  
**Backend:** `saas-templates-backend`  
**Date:** 2026-11-23

## Architecture discovered

| Area | State |
|------|--------|
| Context | `EdgePlatformProvider` — bootstrap, `chromeMode`, switch lifecycle |
| Switch | `idle → validating → switching → synchronizing → idle\|error` |
| Isolation | Cache clear on switch/exit for `edge` + `tm` (+ **`p9` after UX-04 P0**) |
| Routes | `/edge/workspace`, `/configuration`, `/administration`, D-03 `/edge/workspaces/[id]/…` |
| Nav | `EDGE_WORKSPACE_GROUPS` — workspace-scoped IA |
| Domain pages | Shared studios with `activeVerticalId` on many overviews |

## Findings

| ID | Sev | Finding | Remediation |
|----|-----|---------|-------------|
| WS-001 | P0 | `["p9"]` ops queries not cleared on switch → stale alerts/incidents | **Fixed** — add `p9` to cache prefixes |
| WS-002 | P0 | Ops alerts/incidents query keys ignored vertical | **Fixed** — key includes `activeVerticalId` |
| WS-003 | P1 | `/edge/workspace` was links-only hub (no KPIs) | **Fixed** — `EdgeWorkspaceDashboard` |
| WS-004 | P1 | Workspace nav missing Customers / Provisioning | **Fixed** — nav + hub links |
| WS-005 | P1 | Several list APIs lack `verticalId` (sales accounts, billing accounts, trials) | Documented; overviews scoped; list gaps remain |
| WS-006 | P2 | No provider unit tests for cache clear | **Fixed** — contract tests |
| WS-007 | P2 | Trials query key omitted vertical | **Fixed** — key includes vertical |

## Existing functional

- Workspace switch/exit with session revoke + bootstrap refetch
- Prefixed deep-link activation
- Admin memberships + configuration pages (API-backed)
- Tenants / subs / billing / sales / ops / revenue overviews accept `verticalId` where contracts exist
- Context mode banner + shell chromeMode

## Missing / partial

- Full list-level vertical filters for APIs without `verticalId` (sales accounts, billing accounts, ops alerts body)
- Dedicated Customers route (uses Sales studio)
- E2E switch between two workspaces (auth fixture)
- Complete workflow A–F automation
