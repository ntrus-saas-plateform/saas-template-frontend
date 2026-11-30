# 02 — Ecosystem Domain Specification

## Responsibility

The Ecosystem module is the **Global Ecosystem Command Center** — the entry point of the Okapi Edge Global Console.

It answers: what is the current state of the platform-wide ecosystem, what needs attention, and where should operators navigate next.

It does **not** replace Vertical/Product Workspace operational modules.

## Boundaries

| Owns | Does not own |
|------|----------------|
| Cross-vertical visibility and portfolio summary | Vertical CRUD / product editing |
| Aggregated health and attention routing | Incident lifecycle mutation |
| Permission-aware commercial / tenant / provisioning summaries | Subscription, billing, or payment mutation |
| Drill-down into owning domains | Second source of truth for any domain |
| Work Hub attention pointers | Workflow execution engine |

## Identity model (platform)

- **Vertical = Product = Workspace identity** (one business product perimeter).
- **Workspace ≠ Tenant.** One tenant belongs to exactly one Vertical/Product.
- **Customer account ≠ Tenant.**
- **Business Backend Organization ≠ Workspace.**

## Relationship to Global Console vs Workspace

| Context | Ecosystem behavior |
|---------|-------------------|
| Global Console (`chromeMode=global`) | Default; metrics omit workspace verticalId |
| Active workspace session on `/edge` | Banner clarifies metrics remain ecosystem-wide; link to `/edge/workspace` for product scope |

## Domain ownership of consumed data

| Domain | Owner | Ecosystem role |
|--------|-------|----------------|
| Verticals / Catalog | Platform catalog | Portfolio composition |
| Customers (P4) | Sales commercial accounts | Account count oversight |
| Subscriptions (P5) | Subscription service | Active / total oversight |
| Billing (P6) | Billing | Open invoice oversight (authorized) |
| Provisioning (P7) | Provisioning | Request queue stats |
| Tenants (P8) | Tenant management | Portfolio analytics |
| Operations (P9) | Platform operations | Health, alerts, exceptions |
| Acquisition (P10) | Acquisition | Open applications |
| Revenue (P11) | Revenue operations | Availability surface only |
| Workflow / Work Hub (UX-05) | Workflow + ops | Open tasks / exceptions pointers |
| Business Backends | Backend registry + runtime | Registration vs connectivity |

## Aggregation principle

Prefer **authorized domain overview APIs** composed in the Global Console FE over inventing a monolithic ecosystem write model. No duplicate persistence.
