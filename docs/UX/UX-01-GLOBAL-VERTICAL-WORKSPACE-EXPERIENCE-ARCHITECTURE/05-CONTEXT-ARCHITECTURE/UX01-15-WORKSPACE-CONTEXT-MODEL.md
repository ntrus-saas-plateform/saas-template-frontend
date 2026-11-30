# UX01-15 — Workspace Context Model

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-08/09/10; CTX-001/005; D-02/D-04.  
> **Date:** 2026-11-23

## Definitions

| Term | Meaning |
|---|---|
| **Vertical** | Product perimeter (= workspace perimeter) |
| **Workspace** | Edge management environment for one vertical — **not** a tenant |
| **Tenant** | Customer runtime boundary **inside** a vertical (P8) |
| **Active workspace** | Server-confirmed Edge session bound to one `verticalId` |
| **Global mode** | No active workspace **or** explicit Platform selection |

## Workspace identity

| Field | Source of truth | UI use |
|---|---|---|
| `verticalId` | Control plane / bootstrap | Keys, switch target, cache |
| `displayName` | Vertical directory | Switcher, topbar, crumbs |
| `lifecycleStatus` | Vertical services | Labeled dots (not runtime) |
| `membership` | Workspace membership APIs | Access validation |
| `session` | BFF cookie / workspace token | Authz for scoped APIs |

## Active workspace resolution

1. Read bootstrap `activeVerticalId` (or equivalent authoritative field).  
2. Validate membership contains that id.  
3. If missing or mismatched → **no active workspace** (empty states).  
4. **Forbidden:** treat `workspaces[0]` as active for display **or** mutation (CTX-001).  

Post-mitigation code may already enforce this; the contract remains permanent.

## Access validation

| Check | On failure |
|---|---|
| Authenticated Edge session | Login |
| Membership for target | 403 message; stay prior |
| Permission bag for route/action | Omit affordance + page gate |
| Server active matches UI confirmed | Resync bootstrap; prefer server |

## Context transition

Owned by UX01-16. Surfaces: Switcher, CMD, deep-link prompts.

## Session synchronization

- FE provider mirrors server bootstrap.  
- Optimistic UI limited to `SwitchPending` **intent** badge — not confirmed label.  
- On multi-tab: last successful server session wins; detect mismatch on focus/bootstrap refresh (**TARGET** hardening).

## Permission refresh

After successful switch/revoke: re-fetch effective permissions with bootstrap. Do not keep prior vertical’s permission bag for workspace actions.

## Query cache isolation

UX01-17.

## In-flight requests

Cancel or ignore stale; see UX01-17 C3.

## Route compatibility

UX01-18.

## Error handling & rollback

Visible error; restore last confirmed mode/vertical; never leave UI on unconfirmed target (CTX-003).

## Audit trail

Record switch/revoke attempts with actor, from, to, result when P12 logging available.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-X1 | Empty/mismatch never binds mutations to inferred first workspace. |
| AC-X2 | Topbar/switcher confirmed label ≡ bootstrap activeVerticalId. |
| AC-X3 | Permission bag refreshes after switch success. |
