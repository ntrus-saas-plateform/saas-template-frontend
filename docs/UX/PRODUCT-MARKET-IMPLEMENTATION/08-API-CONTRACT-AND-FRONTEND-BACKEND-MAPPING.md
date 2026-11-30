# 08 — API Contract and Frontend/Backend Mapping

## Product & Market routes (authoritative)

| Area | Method | Route | FE client |
|------|--------|-------|-----------|
| Products | GET/POST/PATCH | `edge/products` | `listProducts`, `createProduct`, … |
| Lifecycle | POST | `edge/products/:id/transition` | `transitionProductLifecycle` |
| Versions | GET/POST/publish | `edge/products/:id/versions…` | version helpers |
| Verticals | CRUD + lifecycle | `edge/verticals` | verticals studio |
| Markets | GET/POST/GET/transition | `edge/commercial/markets` | commercial markets panel |
| Market assessments | GET/POST | `…/markets/:id/assessments` | panel (+ sourceRef) |
| Taxonomy | segments/profiles/models | `edge/market-segments` etc. | markets studio tabs |
| Publication readiness | GET/evaluate | `edge/readiness-evaluations` | readiness page |
| **PM targets** | GET/POST | `edge/product-market/targets` | `list/upsertProductMarketTarget` |
| **PM readiness** | GET/evaluate/transition | `edge/product-market/readiness…` | readiness panel |
| Backends | GET/POST | `edge/backends` | backends studio |
| Bindings / compat | product detail APIs | bindings + compatibility | product detail tabs |

## Error mapping

Domain errors (`VALIDATION_ERROR`, `INVALID_STATE_TRANSITION`, `CONFLICT`, `RESOURCE_NOT_FOUND`) surface via `EdgeApiError` message — no silent defaults.

## Types

Frontend `types/edge.ts` mirrors BE enums for product lifecycle, commercial market status, and Product×Market readiness. Shared OpenAPI codegen remains a residual gap (see 13).
