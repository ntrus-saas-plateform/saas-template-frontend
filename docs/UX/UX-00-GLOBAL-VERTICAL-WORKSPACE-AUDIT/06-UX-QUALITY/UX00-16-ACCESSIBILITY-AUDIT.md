# UX00-16 — Accessibility Audit

> Method: markup inspection. Screen reader / axe / keyboard device pass: **NOT VERIFIED**.

| Check | Status | Evidence |
|---|---|---|
| Switcher aria-label | Present | workspace-switcher |
| Runtime sr-only | Present (may include URL) | runtime-status |
| Icon buttons aria-label | Mostly via HeaderIconButton | edge-top-bar |
| Nav accordion aria-expanded/controls | Present | edge-shell |
| main#main-content | Present | edge-shell |
| Skip link | **NOT FOUND** | — |
| Drawer focus trap / restore | **NOT FOUND** | edge-shell mobile |
| CMD keyboard | cmdk + Ctrl/Cmd+K | edge-command-menu |
| Contrast / focus-visible | Token-based; not measured | NOT VERIFIED |
| Touch min on nav | `min-h-[var(--touch-min)]` | CONFIRMED |
