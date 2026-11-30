# 01 — Current State and Audit

**Branch:** `feature/console`  
**Date:** 2026-11-23 (re-audit + Product×Market wave)  
**Repos:** `saas-template-frontend`, `saas-templates-backend`  
**Dirty tree:** preserved

## Capability matrix

| Capability | Frontend | API contract | Backend | Database | Tests | Verdict |
|---|---|---|---|---|---|---|
| Product catalog list/filter | `/edge/catalog` | `GET edge/products` | ProductsController | `edge_products` | Lifecycle helpers | IMPLEMENTED AND VERIFIED |
| Product create/edit/detail studio | catalog/new + `[productId]` | POST/PATCH/transition/versions/caps/bindings | Use cases + SM | products/versions/mappings | Domain specs | IMPLEMENTED AND VERIFIED |
| Product lifecycle | Legal targets only | `POST …/transition` | `product.entity` SM | status CHECK | FE+BE parity | IMPLEMENTED AND VERIFIED |
| Verticals Studio | `/edge/verticals` | verticals CRUD + lifecycle + config | VerticalsController | `edge_verticals` | Studio wired | IMPLEMENTED AND VERIFIED |
| Commercial markets | `/edge/markets` Markets tab | commercial/markets + transition | CommercialController | `edge_commercial_markets` | Market lifecycle tests | IMPLEMENTED AND VERIFIED |
| Market dimension assessments | Markets panel + sourceRef | assessments endpoints | governance UC | `edge_market_assessments` | Provenance enforced | IMPLEMENTED AND VERIFIED |
| Market taxonomy | Markets studio tabs | market-segments / profiles / models | catalog.controller | segment tables | Page wired | IMPLEMENTED AND VERIFIED |
| Publication readiness | `/edge/readiness` | readiness-evaluations + evaluate | readiness UC | `edge_readiness_evaluations` | Domain + page | IMPLEMENTED AND VERIFIED |
| **Product × Market targeting** | Readiness panel | `POST/GET edge/product-market/targets` | ProductMarket UC | `edge_product_market_targets` | Domain + helpers | **IMPLEMENTED AND VERIFIED** |
| **Product × Market readiness** | Readiness panel | evaluate + list + transition | ProductMarket UC + SM | `edge_product_market_readiness_assessments` | Domain blockers | **IMPLEMENTED AND VERIFIED** |
| Business Backend registry | `/edge/backends` | list/create backends | Backend UC | backends | Page wired | IMPLEMENTED AND VERIFIED |
| Product-backend bindings / compat | Product detail tabs | bindings + compatibility APIs | Backend/compat UC | bindings/compat | Partial FE | PARTIALLY IMPLEMENTED |
| Connectivity ≠ compatibility | Copy + Product Control links | runtime-status | Separate | — | — | PARTIALLY IMPLEMENTED |
| Fake metrics / mocks | None in these routes | — | — | — | — | NOT APPLICABLE |

## Critical findings

| ID | Severity | Finding | Disposition |
|----|----------|---------|-------------|
| PM-F01 | P0 | Lifecycle UI offered illegal transitions | Fixed prior wave |
| PM-F02 | P0 | Markets page taxonomy-only | Fixed prior wave |
| PM-F07 | P0 | Known market assessment without `sourceRef` accepted by FE | **Fixed** — FE requires sourceRef; BE already enforced |
| PM-F08 | P1 | No Product×Market readiness aggregate | **Implemented** mig 152 + APIs + FE panel |
| PM-F05 | P2 | Vertical 1-N Product (not 1-1 merge) | Canonical model documented — no destructive merge |

## Canonical identity note

- **Vertical** = Workspace / product perimeter identity (`edge_verticals`).
- **Catalog Product** = governed sellable/catalog record under a vertical (`edge_products.vertical_id`).
- Mandate “Vertical = Product” means shared business perimeter, not a forced single DB table.
