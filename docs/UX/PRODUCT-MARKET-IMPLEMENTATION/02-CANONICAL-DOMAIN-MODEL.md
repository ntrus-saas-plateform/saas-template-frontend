# 02 — Canonical Domain Model

## Identity

| Concept | Persistence | Role |
|---------|-------------|------|
| **Vertical** | `edge_verticals` | Workspace / product perimeter identity |
| **Catalog Product** | `edge_products.vertical_id → vertical` | Governed offering under that perimeter |
| **Workspace** | Bootstrap membership + vertical | Console context for one vertical |
| **Tenant** | Tenant domain | Belongs to exactly one vertical/product |
| **Commercial Market** | `edge_commercial_markets.vertical_id` | Geographic/commercial environment for a vertical |
| **Market segment / profile** | Taxonomy tables | Classification — not a market |
| **Business Backend** | Backend registry | Technical system; not a product |

**Business rule:** Vertical ≈ Product identity for workspace purposes. The catalog may hold one or more product records under a vertical; UI must not invent a second unrelated product identity. Markets attach to **vertical**. Explicit **Product × Market** targeting is persisted in `edge_product_market_targets` (same-vertical enforced); readiness assessments are independent of publication readiness.

## Ownership boundaries

Product & Market owns identity, catalog governance, configuration hooks, market definitions, publication readiness, Product×Market readiness, backend registration and compatibility records.

Does **not** own plans/pricing (Commercial offers), subscriptions, billing, provisioning execution, or tenant IAM.
