# 10 — API Contract and Frontend/Backend Mapping

## Authoritative contracts

Backend Nest controllers + DTOs are source of truth. FE uses `lib/api/edge.ts` clients and typed overview parsers. No OpenAPI codegen in this wave (shared gap with PM-G04).

## Supervision query map

| FE query key | Method | AuthZ (examples) | Parser |
|--------------|--------|------------------|--------|
| `commercial-ecosystem/catalog` | `getCommercialCatalog({view:'GLOBAL'})` | `platform:commercial:catalog:read` | `parseCommercialCatalog` |
| `commercial-ecosystem/catalog-published` | `getCommercialCatalog({view:'PUBLISHED'})` | same | same |
| `commercial-ecosystem/products` | `listProducts` | `platform:products:read` | pagination total |
| `commercial-ecosystem/markets` | `listCommercialMarkets` | `platform:commercial:markets:read` | items length |
| `commercial-ecosystem/sales` | `getSalesOverview` | sales read perms | `parseSalesOverview` |
| `commercial-ecosystem/acquisition` | `getAcquisitionOverview` | acquisition read | `unwrapData` |
| `commercial-ecosystem/subscriptions` | `getSubscriptionOverview` | subscriptions read | `parseSubscriptionOverview` |
| `commercial-ecosystem/billing` | `getBillingOverview` | billing read | `parseBillingOverview` |
| `commercial-ecosystem/revenue` | `getRevenueOverview` | `platform:revenue:read` | `unwrapData` |

## Commercial studio mutations (selected)

| Action | Route family |
|--------|--------------|
| Plans CRUD / publish / readiness | `/edge/commercial/plans*` |
| Packages / addons / price books | matching commercial controller paths |
| Discount evaluate | `POST .../discounts/evaluate-approval` |
| Markets transition | `POST .../markets/:id/transition` |

## Sync policy

Field mismatches must be fixed at DTO/controller or via versioned adapter — not silent FE renaming. Overview parsers tolerate missing fields (`null` / Unavailable) rather than inventing defaults.
