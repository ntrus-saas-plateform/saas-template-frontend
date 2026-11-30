# UX00-07 — Responsive and Accessibility Audit

**Method:** Static code review of shell/topbar/switcher/command menu.  
**Note:** Interactive device testing was **not** executed in this pass — findings are code-derived; mark as *observed in markup* vs *verified on device*.

## 1. Breakpoint behavior (Tailwind classes)

| Viewport | Sidebar | Topbar | Notes |
|---|---|---|---|
| Desktop large (`xl`/`2xl`) | Fixed 256px | Full crumbs, health text | Crumbs max-width capped |
| Desktop / laptop (`lg+`) | Fixed sidebar | Switcher + actions | Drawer forced closed via matchMedia |
| Tablet (`md`–`lg`) | Drawer | Search bar appears at `md` | Logo compact |
| Mobile (`<md`) | Drawer | Icon search, truncated switcher | High action density remains |

## 2. Mobile drawer

| Check | Status |
|---|---|
| Overlay click closes | Yes |
| Escape closes | Yes (listener) |
| `role="dialog"` + `aria-modal` | Yes |
| Focus trap | **Not implemented** |
| Focus restore to menu button | **Not implemented** |
| Body scroll lock | Shell is `fixed inset-0 overflow-hidden` — page scroll already constrained; drawer itself scrolls nav |
| Close on navigate | `onNavigate` closes | Yes |

## 3. Keyboard

| Surface | Support |
|---|---|
| Command menu | cmdk list; Ctrl/Cmd+K; Esc |
| Switcher | Dropdown menu primitives (Radix) — generally keyboardable |
| Sidebar accordion | Buttons with `aria-expanded` / `aria-controls` |
| Skip to main | `id="main-content"` present; **no visible skip link** found in shell |

## 4. Accessibility markers

| Item | Status |
|---|---|
| Switcher `aria-label` | “Select vertical workspace” |
| Runtime `sr-only` text | Yes (includes potentially sensitive URL) |
| Icon buttons | Mostly `aria-label` via `HeaderIconButton` |
| Focus visible | Relies on design-system defaults — not audited visually |
| Contrast | Token-based — not measured |
| Touch targets | `min-h-[var(--touch-min)]` on nav items; topbar icons `size-8` |

## 5. Overflow / density risks

- Provisioning accordion: 14 links — long scroll on mobile drawer.
- Data tables on commercial/billing/tenants — horizontal overflow likely on small screens (module-level; not shell).
- Breadcrumbs hidden until `xl` — mobile users lose path context.
- Dual status dots in switcher trigger — small hit/read area.

## 6. Command menu on mobile

- Full-screen overlay; input autofocus.
- No explicit focus trap beyond overlay button + dialog content (cmdk).
- Backdrop is a `<button>` — good for click-to-dismiss; ensure focus order is sane.

## 7. Test matrix (for UX-01 readiness — not executed here)

| Scenario | Desktop | Tablet | Mobile |
|---|---|---|---|
| Open drawer, Tab through, Esc | — | Required | Required |
| Switch workspace during open drawer | — | Required | Required |
| Cmd/Ctrl+K open/close | Required | Required | Required |
| Create menu + notifications | Required | Required | Required |
| Table horizontal scroll pages | Sample 3 dense pages | Sample | Sample |

## 8. Issues cross-ref

UX00-A11Y-001 focus trap/restore; UX00-A11Y-002 skip link; UX00-RSP-001 crumb visibility; UX00-RSP-002 provisioning nav length.
