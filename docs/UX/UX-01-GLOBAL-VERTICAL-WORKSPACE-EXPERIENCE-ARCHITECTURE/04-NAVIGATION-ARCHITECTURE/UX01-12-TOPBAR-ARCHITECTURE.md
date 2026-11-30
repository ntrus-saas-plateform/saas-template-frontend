# UX01-12 — Topbar Architecture

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-06, TOP-001…004, RUN-001, PER-004.  
> **Date:** 2026-11-23

## Zone layout (LTR desktop)

| # | Zone | Content | Rules |
|---|---|---|---|
| 1 | Nav control | Collapse / mobile menu | Opens drawer on small screens |
| 2 | Context | Mode label + vertical name or “Platform” | Shows **confirmed** vertical only during/after switch; pending badge allowed |
| 3 | Breadcrumbs | Path crumbs | Visible from xl; collapse earlier (RSP-001) — still available via title on small |
| 4 | Search / Command | Opens Command Menu | TOP-004: same cmdk — **document as intentional**, not a second search product |
| 5 | Create | Registry create actions | Permission-filtered (PER-001) |
| 6 | Environment | Lab/Stage/Prod from config | No hard-coded Lab default in prod builds (TOP-003) |
| 7 | Runtime / BB chip | Health/runtime | Gated; **no URL** (RUN-001); `workspace:read` vs elevated (PER-004) |
| 8 | Notifications | Alert inbox | Typed hrefs (TOP-001 / UX01-21) |
| 9 | Help | Docs URL from config | Not localhost in production (TOP-002) |
| 10 | User | Profile / logout | — |

## Laptop / tablet / mobile

- Prefer Context + Command + Notifications + User always visible.  
- Create → overflow menu.  
- Env/Help/Runtime may overflow.  
- Breadcrumbs yield to Context title.

## Consistency

Create entries ≡ CMD create section ≡ registry `createAction` ids.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-TB1 | Create menu hides unauthorized actions. |
| AC-TB2 | Help URL configurable; prod ≠ developer localhost. |
| AC-TB3 | Notification navigation uses typed href when present. |
| AC-TB4 | Context zone never labels unconfirmed target as active. |
