# UX01-18 — Route Compatibility and Recovery

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-CTX-004; UX00-04 deep-link notes.  
> **Date:** 2026-11-23

## Problem

Switching workspace while on a child resource URL performed **no** route rewrite (UX-00). Operators could remain on a detail that belongs to the previous vertical while chrome shows the new vertical.

## Compatibility classes

| Class | Meaning | On successful switch |
|---|---|---|
| `global-only` | Platform governance / registry | Stay if still in Global intent; if entering Workspace, optionally stay read-only or redirect to workspace overview per product — default **stay** for admins on administrators/security |
| `workspace-compatible` | Lists that refetch by active vertical | **Stay**; trigger refetch under new vertical |
| `resource-bound` | Entity ids tied to one vertical | **Redirect** to workspace overview (`/edge/workspace`) or Global portfolio if no workspace |
| `orphan-ok` | Tools that self-empty/forbid | Stay; page empty/forbidden states |

## Classification examples (shipped paths)

| Path | Class |
|---|---|
| `/edge` | global-only / hybrid escape |
| `/edge/tenants` | workspace-compatible |
| `/edge/tenants/[id]` | resource-bound |
| `/edge/subscriptions/[id]` | resource-bound |
| `/edge/commercial/plans/[id]` | resource-bound |
| `/edge/sales/opportunities/[id]` | resource-bound |
| `/edge/administrators` | global-only |
| `/edge/security` | global-only (until dual-mode exists) |
| `/edge/operations` | workspace-compatible (filter) |
| `/edge/keycloak` | orphan-ok |

Registry field: `compatibility` (UX01-10).

## Recovery matrix

| Situation | Recovery |
|---|---|
| Switch on resource-bound | `replace` → `/edge/workspace` (if IdleWorkspace) else `/edge` |
| Deep link requires WS, none active | Empty state + Activate CTA — **no** silent activate |
| Switch fails | Keep route + previous confirmed context |
| Future prefixed URL verticalId ≠ session (D-03 B) | Resync switch or reject with error |
| Notification href resource-bound foreign vertical | Prompt switch or open in Global supervision if allowed |

## Shared helper

Single `applyWorkspaceRoutePolicy({ pathname, nextVerticalId, mode })` used by provider after bootstrap_ok — same policy for switcher and CMD.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-P1 | Documented class on every registry route used in sidebar/CMD. |
| AC-P2 | Switching on tenant detail leaves detail URL of prior tenant. |
| AC-P3 | Policy helper covered by unit tests for each class. |
