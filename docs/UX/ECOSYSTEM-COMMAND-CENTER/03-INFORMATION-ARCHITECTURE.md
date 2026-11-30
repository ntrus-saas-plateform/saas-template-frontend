# 03 — Information Architecture

## Page structure (`/edge`)

Implemented order (importance-first; empty permission sections omitted):

1. **Context banner** — Global vs workspace chrome clarification (`EdgeContextModeBanner`).
2. **Header** — Title “Ecosystem”, Global scope badge, health tone, freshness, actions (Refresh, Work Hub, Portfolio, Operations, New product).
3. **Workspace session notice** — Only when `chromeMode === "workspace"`.
4. **Ecosystem health** — Availability, alerts, incidents, BB runtime.
5. **Vertical / product portfolio** — Counts + status distribution badges.
6. **Tenant ecosystem** — Portfolio analytics KPIs.
7. **Commercial oversight** — Subscriptions, billing, acquisition, customers, revenue availability.
8. **Provisioning & backends** — Request stats + registry lifecycle + runtime.
9. **Platform operations** — Health summary + Attention alert list with deep links.
10. **Work Hub & workflows** — Open tasks, open exceptions, alert sample → `/edge/work`.
11. **Command navigation** — Permission-filtered `EDGE_NAV_GROUPS` shortcuts.

## Explicitly deferred on landing

| Section | Reason |
|---------|--------|
| Full product management table | Belongs to Verticals Studio / Catalog |
| Full Work Hub / approvals UI | UX-05 Work Hub |
| Recent cross-domain activity timeline | No safe aggregated feed yet |
| Decorative charts | No authoritative time-series on landing |

## Drill-down map

| Signal | Destination |
|--------|-------------|
| Portfolio / verticals | `/edge/verticals` |
| Catalog products | `/edge/catalog` |
| Tenants | `/edge/tenants` |
| Provisioning queue | `/edge/provisioning-requests` |
| Backends | `/edge/backends` |
| Subscriptions | `/edge/subscriptions` |
| Billing | `/edge/billing` |
| Customers | `/edge/customers` |
| Acquisition | `/edge/acquisition` |
| Revenue | `/edge/revenue` |
| Alerts / incidents | `/edge/operations` (+ incident query) |
| Workflows / exceptions | `/edge/work?section=…` |
| Product Control | `/edge/provisioning/product-controls` |

## Navigation source of truth

`lib/edge/nav-registry.ts` → `EDGE_NAV_GROUPS`. Ecosystem quick nav filters out `scope: "workspace"` and permission-denies items.
