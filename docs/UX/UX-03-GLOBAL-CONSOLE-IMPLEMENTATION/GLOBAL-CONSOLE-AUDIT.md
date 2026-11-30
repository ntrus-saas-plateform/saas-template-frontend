# UX-03 — Global Console Audit

**Branch:** `feature/console`  
**Repo:** `saas-template-frontend`

## Architecture discovered

- Shell: UX-01 (`EdgeShell`, nav registry, workspace switcher).
- Design system: UX-02 tokens + shared primitives.
- Global routes under `app/(edge-console)/edge/**` (catalog, verticals, tenants, commercial, subscriptions, billing, ops, provisioning, backends, admins, audit, security…).
- Workspace routes under `/edge/workspace*` — out of UX-03 execution scope (UX-04).

## Findings (actionable)

| ID | Sev | Area | Finding | Resolution |
|----|-----|------|---------|------------|
| GC-001 | P1 | Dashboard | `/edge` was a thin portfolio teaser (2 counts) | **Fixed** — ecosystem dashboard |
| GC-002 | P1 | Metrics | Risk of inventing zeros on error | **Fixed** — Unavailable vs 0 (dashboard + subs/billing/sales) |
| GC-003 | P2 | Scope | Workspace session could confuse dashboard scope | **Fixed** — banner + ecosystem note |
| GC-004 | P2 | Catalog | Weak page chrome / IA vs portfolio | **Fixed** — PageHeader + FilterBar |
| GC-005 | P2 | Prov ops | Double padding + ad-hoc status tones | **Fixed** — PageHeader + DomainStatusBadge + FilterBar |
| GC-006 | P2 | Nav | Home labeled “Portfolio” only | **Fixed** — Ecosystem console |
| GC-007 | P3 | Billing/Sales modules | Large studios already API-wired | Deferred deep rewrite; overview fake-zeros fixed |
| GC-008 | Blocked | Global search index | No dedicated search API beyond CMD+K | REMAINING-GAPS |
| GC-009 | P2 | Audit chrome | Bespoke header | **Fixed** — PageHeader |
| GC-010 | P2 | Backends/verticals filters | Ad-hoc controls | **Fixed** — FilterBar + StatusBadge |

## Domain boundaries verified

- Vertical = Product (portfolio + catalog share product/vertical APIs).
- Tenant ≠ workspace ≠ account ≠ subscription.
- Billing ≠ subscription ≠ provisioning authority.
- Platform admins ≠ tenant IAM.
