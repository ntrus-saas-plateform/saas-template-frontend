# UX01-13 — Command Center Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-07, NAV-006, PER-001, CTX-003.  
> **Date:** 2026-11-23

## Layered model

| Layer | When visible | Contents |
|---|---|---|
| **Global Command Center** | `mode=global` | Global navigation, platform actions, “Switch to workspace…” |
| **Workspace Command Center** | `mode=workspace` | Scoped navigation, vertical actions, “Exit to Platform” |
| **Command Menu (cmdk)** | Both (⌘K / Ctrl+K) | Projection of registry + contextual actions |
| **Quick Actions** | Lists/rows | Row-level shortcuts from action registry |
| **Create Actions** | Topbar + CMD | `createAction` entries |
| **Contextual Actions** | Detail headers | Resource-bound actions |

## Command Menu rules

1. Build items **only** from registry + registered contextual actions (no parallel static NAV_COMMANDS — NAV-006 / PER-001).  
2. Filter by mode, permissions, `notSwitching` condition.  
3. Workspace switch entries call the **same** switch helper as the switcher (CTX-003).  
4. Failed command → visible error; no silent return.  
5. Destructive / audit-flagged → confirmation step (UX01-19).

## Deduplication

Stable `action.id` appears once across Topbar Create, CMD, and contextual menus.

## Mobile

Full-screen command sheet; same filtered item set; focus trap while open.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-CM1 | Unauthorized create/nav items absent from CMD. |
| AC-CM2 | Switch from CMD and Switcher share one code path. |
| AC-CM3 | CMD item set ⊆ registry ∪ contextual registry. |
