# UX01-11 — Sidebar Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-05, NAV-001…005, PER-002.  
> **Date:** 2026-11-23

## Responsibilities

- Project the **current chrome mode** IA (Global or Workspace).  
- Apply permission and visibility filters from the route registry.  
- Communicate active route with `aria-current="page"`.  
- Support collapsed, expanded, and drawer presentations (UX01-25).

## Mode-aware composition

| Mode | Groups shown |
|---|---|
| `global` | UX01-06 Global groups only |
| `workspace` | UX01-09 Workspace groups only |
| `switch_pending` | Previous mode groups; items disabled for navigation that would mutate context |

Never render full Global + full Workspace trees as if they were the same Platform list (UX00-NAV-003).

## States

| State | Desktop | Tablet/Mobile |
|---|---|---|
| Expanded | Labels + section titles | — |
| Collapsed | Icons + tooltips; optional flyout | — |
| Drawer open | — | Temporary overlay; **focus trapped**; Esc closes; focus restored (A11Y-001) |
| Drawer closed | — | Hidden from a11y tree |

## Grouping rules

1. **Cluster Provisioning** under one parent (NAV-005).  
2. **Operations** is its own group — not under Tenants (NAV-004).  
3. **No false twins:** Security/Commercial appear in Workspace only if scoped/dual-mode (NAV-001 / D-08).  
4. Every item: `requiredAnyPermissions` or explicit documented public-within-auth (PER-002).

## Active matching

Delegates to registry `activeMatch` (UX01-10). Unit-test collision pairs (`/edge` vs children).

## Empty / forbidden

- No active workspace + workspace-only sidebar → show Global or locked Workspace with CTA.  
- Permission miss → omit item (prefer omit over disabled spam); pages still enforce server authz.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-SB1 | Mode change swaps group set without duplicate Security twin. |
| AC-SB2 | Drawer traps focus and restores on close. |
| AC-SB3 | Provisioning children not all top-level peers. |
