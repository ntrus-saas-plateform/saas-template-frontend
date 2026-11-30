# UX00-07 — Command Menu Audit

> **Evidence:** `[frontend] components/edge/edge-command-menu.tsx`

| Topic | Finding | Class |
|---|---|---|
| NAV_COMMANDS | Static ~12 routes (Portfolio, Catalog, Billing, Subscriptions, Tenants, Ops, Verticals, Backends, Product Control, Registry, Admins, Security, Audit) | CONFIRMED |
| Missing vs sidebar | Marketing, Sales, Acquisition, Revenue, Commercial, Markets, Readiness, most Provisioning, Workspace | CONFIRMED |
| Permissions | None | CONFIRMED |
| Create | Vertical, product, BB — ungated | CONFIRMED |
| Workspace switch | `void switchWorkspace` — no pending, no error UI | CONFIRMED L256-259 |
| Shortcut | Ctrl/Cmd+K capture on `/edge*`, Esc closes | CONFIRMED |
| Routes real? | Listed hrefs exist | CONFIRMED |
| Shared switch helper with Switcher | **NOT FOUND** | NOT FOUND |
| A11y / mobile | Overlay + cmdk; device pass NOT VERIFIED | PARTIAL |

**RECOMMENDATION:** Single nav/command registry; reuse switcher transition (pending/error/route policy).
