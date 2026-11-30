# UX01-25 — Responsive Shell Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-15; RSP-001/002; A11Y drawer/skip.  
> **Date:** 2026-11-23

## Principle

Mobile is a **recomposition** of chrome and content priority — not a horizontal squeeze of the desktop denseness.

## Breakpoint behavior

| Surface | Sidebar | Topbar | Tables | Detail | CMD |
|---|---|---|---|---|---|
| **Desktop** | Expanded default; collapsible | All zones | Dense; sticky filters | Split or route | Dialog |
| **Laptop** | Collapsible | Crumbs shorten | Dense | Route | Dialog |
| **Tablet** | Drawer | Compact (context, CMD, alerts, user) | Critical columns / horizontal scroll | Full screen | Sheet |
| **Mobile** | Drawer + focus trap | Context + CMD + alerts + user | Stacked cards or essential cols | Full screen | Full-sheet |

## Preserved on small screens (non-negotiable)

1. Workspace switch / Platform exit  
2. Primary domain browse (tenants, subscriptions, billing, ops — as permitted)  
3. Create (if permitted) via overflow  
4. Notifications  
5. Logout / user  
6. Skip link target `#main`

## Tables (RSP-002)

- Define column priority tiers: P0 identity, P1 status, P2 metrics, P3 actions.  
- On narrow: show P0–P1; move rest into detail.  
- Avoid pure overflow without affordance.

## Breadcrumbs (RSP-001)

Hidden early is acceptable if Context zone carries equivalent orientation.

## Keyboard

- Desktop shortcut opens CMD.  
- Esc closes drawer, CMD, menus.  
- Focus returns to opener.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-RS1 | Drawer focus trap + restore verified on tablet/mobile viewport. |
| AC-RS2 | Switcher reachable without horizontal page scroll hacks. |
| AC-RS3 | Essential ops path completable on 375px-wide layout. |

Device matrix was **NOT VERIFIED** in UX-00 — UX-02 must run it.
